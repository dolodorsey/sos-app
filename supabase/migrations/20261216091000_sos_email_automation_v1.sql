-- Additive, non-backfilling, disabled-by-default S.O.S. email infrastructure.
-- Preview and independently QA before applying to the live SOS project.
-- All recipient data is server-only. Do not enable outbound marketing here.
create schema if not exists private;

create table if not exists public.sos_email_runtime_v1 (
  singleton boolean primary key default true check(singleton),
  intake_enabled boolean not null default false,
  app_events_enabled boolean not null default false,
  send_enabled boolean not null default false,
  daily_cap integer not null default 50 check(daily_cap between 1 and 1000)
);
insert into public.sos_email_runtime_v1(singleton) values(true) on conflict do nothing;
create table if not exists public.sos_email_intake_v1 (
  id uuid primary key default gen_random_uuid(),
  email text not null check(length(email) between 3 and 254),
  intent text not null check(intent in ('download','civilian','superhero','team','partner')),
  source text not null, campaign text not null, placement text not null,
  ip_hash text not null, requested_at timestamptz not null default now(),
  marketing_opt_in boolean not null default false,
  consent_version text not null default 'sos-email-intake-v1-2026-12-16',
  consent_state text not null default 'request_only' check(consent_state in ('request_only','marketing_opt_in_pending_confirmation')),
  dedupe_key text not null unique
);
create index if not exists sos_email_intake_email_time_idx on public.sos_email_intake_v1(email,requested_at);
create index if not exists sos_email_intake_ip_time_idx on public.sos_email_intake_v1(ip_hash,requested_at);
create index if not exists sos_email_intake_time_idx on public.sos_email_intake_v1(requested_at);

create table if not exists public.sos_email_outbox_v1 (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text unique not null, template_key text not null,
  email text not null check(length(email) between 3 and 254),
  event_source text not null, entity_ref uuid,
  state text not null default 'queued' check(state in ('queued','leased','accepted','delivered','bounced','complained','failed','suppressed')),
  created_at timestamptz not null default now(), next_attempt_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '23 hours',
  attempt_count integer not null default 0,
  lease_id uuid, leased_until timestamptz,
  provider_email_id text unique, accepted_at timestamptz, delivered_at timestamptz,
  last_reason text, updated_at timestamptz not null default now()
);
create index if not exists sos_email_outbox_ready_idx on public.sos_email_outbox_v1(state,next_attempt_at,created_at);
create table if not exists public.sos_email_suppression_v1 (
  email text primary key, reason text not null, created_at timestamptz not null default now()
);
create table if not exists public.sos_email_delivery_event_v1(
  event_id text primary key, provider_email_id text not null,
  type text not null, received_at timestamptz not null default now()
);
create table if not exists public.sos_email_attempt_budget_v1(
  utc_day date primary key, reserved integer not null default 0 check(reserved>=0)
);
alter table public.sos_email_runtime_v1 enable row level security;
alter table public.sos_email_intake_v1 enable row level security;
alter table public.sos_email_outbox_v1 enable row level security;
alter table public.sos_email_suppression_v1 enable row level security;
alter table public.sos_email_delivery_event_v1 enable row level security;
alter table public.sos_email_attempt_budget_v1 enable row level security;
revoke all on public.sos_email_runtime_v1, public.sos_email_intake_v1, public.sos_email_outbox_v1, public.sos_email_suppression_v1, public.sos_email_delivery_event_v1, public.sos_email_attempt_budget_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.sos_email_runtime_v1, public.sos_email_intake_v1, public.sos_email_outbox_v1, public.sos_email_suppression_v1, public.sos_email_delivery_event_v1, public.sos_email_attempt_budget_v1 to service_role;

-- Publicly callable only by the server service role through PostgREST; no browser grant.
create or replace function public.sos_email_capture_v1(p_email text,p_intent text,p_source text,p_campaign text,p_placement text,p_marketing_opt_in boolean,p_ip_hash text)
returns text language plpgsql security invoker set search_path='' as $$
declare addr text:=lower(btrim(p_email)); dkey text; lead_id uuid; optin boolean:=coalesce(p_marketing_opt_in,false);
begin
  if not coalesce((select intake_enabled from public.sos_email_runtime_v1 where singleton),false) then return 'disabled'; end if;
  if addr is null or length(addr)>254 or addr !~ '^[^[:space:]@<>]+@[^[:space:]@<>]+[.][^[:space:]@<>]+$' or
     p_intent is null or p_intent not in ('download','civilian','superhero','team','partner') or
     p_source is null or p_source !~ '^[a-z0-9_-]{1,64}$' or p_campaign is null or p_campaign !~ '^[a-z0-9_-]{1,64}$' or
     p_placement is null or p_placement !~ '^[a-z0-9_-]{1,64}$' or p_ip_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended('sos_email_capture_v1',0));
  -- One template per recipient per rolling 24h, max two distinct requests/email/day,
  -- max six requests/IP/hour and 30 total new requests/hour; no implicit marketing consent.
  if exists(select 1 from public.sos_email_intake_v1 i where i.email=addr and i.intent=p_intent and i.requested_at>now()-interval '24 hours') then return 'duplicate'; end if;
  if (select count(*) from public.sos_email_intake_v1 where email=addr and requested_at>now()-interval '24 hours')>=2 or
     (select count(*) from public.sos_email_intake_v1 where ip_hash=p_ip_hash and requested_at>now()-interval '1 hour')>=6 or
     (select count(*) from public.sos_email_intake_v1 where requested_at>now()-interval '1 hour')>=30 then return 'rate_limited'; end if;
  dkey:=md5(addr||'|'||p_intent||'|'||((now() at time zone 'UTC')::date)::text);
  insert into public.sos_email_intake_v1(email,intent,source,campaign,placement,ip_hash,marketing_opt_in,consent_state,dedupe_key)
  values(addr,p_intent,p_source,p_campaign,p_placement,p_ip_hash,optin,case when optin then 'marketing_opt_in_pending_confirmation' else 'request_only' end,dkey)
  on conflict(dedupe_key) do nothing returning id into lead_id;
  if lead_id is null then return 'duplicate'; end if;
  if not exists(select 1 from public.sos_email_suppression_v1 where email=addr) then
    insert into public.sos_email_outbox_v1(dedupe_key,template_key,email,event_source,entity_ref)
    values('intake:'||dkey,'get_'||p_intent,addr,'conversion_intake',lead_id) on conflict(dedupe_key) do nothing;
  end if;
  return 'recorded';
end $$;
revoke all on function public.sos_email_capture_v1(text,text,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.sos_email_capture_v1(text,text,text,text,text,boolean,text) to service_role;

create or replace function public.sos_email_claim_v1(p_limit integer default 10)
returns table(id uuid,lease_id uuid,template_key text,email text) language plpgsql security invoker set search_path='' as $$
declare cap integer; daykey date:=(now() at time zone 'UTC')::date; used integer; claimed integer;
begin
  select r.daily_cap into cap from public.sos_email_runtime_v1 r where r.singleton and r.send_enabled for update;
  if not found then return; end if;
  insert into public.sos_email_attempt_budget_v1(utc_day) values(daykey) on conflict do nothing;
  select b.reserved into used from public.sos_email_attempt_budget_v1 b where b.utc_day=daykey for update;
  update public.sos_email_outbox_v1 o set state='failed',last_reason='stale_or_exhausted',updated_at=now()
    where (o.state='queued' or (o.state='leased' and o.leased_until<now())) and (o.expires_at<=now() or o.attempt_count>=4);
  update public.sos_email_outbox_v1 o set state='suppressed',last_reason='suppression',updated_at=now()
    where (o.state='queued' or (o.state='leased' and o.leased_until<now())) and exists(select 1 from public.sos_email_suppression_v1 s where s.email=o.email);
  return query with candidates as (
    select o.id from public.sos_email_outbox_v1 o
    where (o.state='queued' or (o.state='leased' and o.leased_until<now())) and o.next_attempt_at<=now()
      and o.expires_at>now() and o.attempt_count<4 and not exists(select 1 from public.sos_email_suppression_v1 s where s.email=o.email)
    order by case when o.event_source='conversion_intake' then 1 else 0 end,o.created_at
    limit greatest(0,least(coalesce(p_limit,10),10,cap-used)) for update skip locked
  ), lease as (
    update public.sos_email_outbox_v1 o set state='leased',lease_id=gen_random_uuid(),leased_until=now()+interval '5 minutes',attempt_count=o.attempt_count+1,updated_at=now()
    from candidates c where o.id=c.id returning o.id,o.lease_id,o.template_key,o.email
  ) select l.id,l.lease_id,l.template_key,l.email from lease l;
  get diagnostics claimed=row_count;
  update public.sos_email_attempt_budget_v1 b set reserved=b.reserved+claimed where b.utc_day=daykey;
end $$;
revoke all on function public.sos_email_claim_v1(integer) from public,anon,authenticated;
grant execute on function public.sos_email_claim_v1(integer) to service_role;

create or replace function public.sos_email_job_allowed_v1(p_id uuid,p_lease uuid)
returns boolean language sql stable security invoker set search_path='' as $$
  select coalesce((select send_enabled from public.sos_email_runtime_v1 where singleton),false)
   and exists(select 1 from public.sos_email_outbox_v1 o where o.id=p_id and o.lease_id=p_lease and o.state='leased' and o.leased_until>now() and o.expires_at>now()
      and not exists(select 1 from public.sos_email_suppression_v1 s where s.email=o.email));
$$;
revoke all on function public.sos_email_job_allowed_v1(uuid,uuid) from public,anon,authenticated;
grant execute on function public.sos_email_job_allowed_v1(uuid,uuid) to service_role;
create or replace function public.sos_email_finish_v1(p_id uuid,p_lease uuid,p_result text,p_provider_id text,p_reason text)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if p_result not in ('accepted','retry','failed','suppressed') or (p_result='accepted' and (p_provider_id is null or p_provider_id !~ '^[A-Za-z0-9-]{8,128}$')) then raise exception 'Invalid provider result'; end if;
  update public.sos_email_outbox_v1 o set
    state=case when p_result='retry' and o.attempt_count<4 and o.expires_at>now()+interval '5 minutes' then 'queued' when p_result='retry' then 'failed' else p_result end,
    provider_email_id=case when p_result='accepted' then p_provider_id else o.provider_email_id end,
    accepted_at=case when p_result='accepted' then now() else o.accepted_at end,
    next_attempt_at=case when p_result='retry' then now()+make_interval(mins=>5*o.attempt_count*o.attempt_count) else o.next_attempt_at end,
    last_reason=left(p_reason,100),leased_until=null,lease_id=null,updated_at=now()
  where o.id=p_id and o.lease_id=p_lease and o.state='leased';
  if not found then raise exception 'Lease no longer current'; end if;
end $$;
revoke all on function public.sos_email_finish_v1(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.sos_email_finish_v1(uuid,uuid,text,text,text) to service_role;

create or replace function public.sos_email_event_v1(p_event_id text,p_provider_id text,p_event_type text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare dest text;
begin
  if p_event_type not in ('email.sent','email.delivered','email.delivery_delayed','email.bounced','email.complained','email.failed','email.suppressed') or length(p_event_id)>200 then return false; end if;
  select o.email into dest from public.sos_email_outbox_v1 o where o.provider_email_id=p_provider_id for update;
  -- Only authenticated, flow-tagged S.O.S. events reach this RPC. Retry an early receipt until its provider ID exists.
  if not found then return false; end if;
  insert into public.sos_email_delivery_event_v1(event_id,provider_email_id,type) values(p_event_id,p_provider_id,p_event_type) on conflict(event_id) do nothing;
  if not found then return true; end if;
  if p_event_type in ('email.bounced','email.complained','email.suppressed') then
    insert into public.sos_email_suppression_v1(email,reason) values(dest,p_event_type) on conflict(email) do update set reason=case when excluded.reason='email.complained' then excluded.reason else public.sos_email_suppression_v1.reason end;
  end if;
  update public.sos_email_outbox_v1 o set state=case
    when o.state='complained' then 'complained'
    when p_event_type='email.complained' then 'complained'
    when o.state in ('bounced','suppressed') then o.state
    when p_event_type='email.bounced' then 'bounced'
    when p_event_type='email.suppressed' then 'suppressed'
    when p_event_type='email.delivered' then 'delivered'
    when p_event_type='email.failed' and o.state<>'delivered' then 'failed'
    else o.state end,
    delivered_at=case when p_event_type='email.delivered' then coalesce(o.delivered_at,now()) else o.delivered_at end,updated_at=now()
    where o.provider_email_id=p_provider_id;
  return true;
end $$;
revoke all on function public.sos_email_event_v1(text,text,text) from public,anon,authenticated;
grant execute on function public.sos_email_event_v1(text,text,text) to service_role;

-- Trigger helpers have no client execute grants and cannot be invoked via the public API.
create or replace function private.sos_email_verified_address_v1(p_user uuid)
returns text language sql stable security definer set search_path='' as $$
 select lower(btrim(a.email)) from public.sos_users u join auth.users a on a.id=u.auth_id
 where u.id=p_user and not coalesce(u.is_demo,false) and u.deleted_at is null and u.role in ('citizen','hero') and u.status in ('active','pending_verification')
 and a.email_confirmed_at is not null and a.email is not null and lower(btrim(a.email))=lower(btrim(u.email));
$$;
revoke all on function private.sos_email_verified_address_v1(uuid) from public,anon,authenticated;
create or replace function private.sos_email_enqueue_v1(p_key text,p_template text,p_email text,p_src text,p_ref uuid,p_ttl_minutes integer default 1380)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not coalesce((select app_events_enabled from public.sos_email_runtime_v1 where singleton),false) or p_email is null or p_email !~ '^[^[:space:]@<>]+@[^[:space:]@<>]+[.][^[:space:]@<>]+$' or
    p_template not in ('civilian_welcome','hero_welcome','application_received','application_documents','application_review','application_approved','application_conditional','application_waitlisted','application_closed','mission_requested','mission_assigned','mission_complete','mission_canceled','hero_mission_complete','payment_captured','payment_failed','refund_update','payout_update','membership_update','support_received','support_resolved') then return; end if;
  if exists(select 1 from public.sos_email_suppression_v1 where email=p_email) then return; end if;
  insert into public.sos_email_outbox_v1(dedupe_key,template_key,email,event_source,entity_ref,expires_at)
  values(p_key,p_template,p_email,p_src,p_ref,now()+make_interval(mins=>greatest(1,least(p_ttl_minutes,1380)))) on conflict(dedupe_key) do nothing;
end $$;
revoke all on function private.sos_email_enqueue_v1(text,text,text,text,uuid,integer) from public,anon,authenticated;

create or replace function private.sos_email_signup_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare u record; addr text;
begin
  if not coalesce((select app_events_enabled from public.sos_email_runtime_v1 where singleton),false) then return new; end if;
  if tg_table_schema='auth' then
    if new.email_confirmed_at is null then return new; end if;
    select s.id,s.role into u from public.sos_users s where s.auth_id=new.id and s.role in ('citizen','hero');
  else
    select new.id as id,new.role as role into u;
  end if;
  if u.id is not null and u.role in ('citizen','hero') then
    addr:=private.sos_email_verified_address_v1(u.id);
    perform private.sos_email_enqueue_v1('user:'||u.id||':welcome',case when u.role='hero' then 'hero_welcome' else 'civilian_welcome' end,addr,'signup',u.id);
  end if;
  return new;
exception when others then raise warning 'S.O.S. signup email queue error SQLSTATE %',SQLSTATE; return new;
end $$;
revoke all on function private.sos_email_signup_v1() from public,anon,authenticated;
create trigger sos_email_signup_v1 after insert on public.sos_users for each row execute function private.sos_email_signup_v1();
create trigger sos_email_confirmed_v1 after update of email_confirmed_at on auth.users for each row when (old.email_confirmed_at is distinct from new.email_confirmed_at) execute function private.sos_email_signup_v1();

create or replace function private.sos_email_application_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare addr text; template text;
begin
  if not coalesce((select app_events_enabled from public.sos_email_runtime_v1 where singleton),false) then return new; end if;
  select lower(btrim(a.email)) into addr from auth.users a where a.id=new.source_auth_id and a.email_confirmed_at is not null and lower(btrim(a.email))=lower(btrim(new.email));
  if addr is null and new.source_user_id is not null then addr:=private.sos_email_verified_address_v1(new.source_user_id); if addr is distinct from lower(btrim(new.email)) then addr:=null; end if; end if;
  if addr is null then return new; end if;
  if tg_op='INSERT' or (tg_op='UPDATE' and (old.source_auth_id is distinct from new.source_auth_id or old.source_user_id is distinct from new.source_user_id)) then
    perform private.sos_email_enqueue_v1('application:'||new.id||':received','application_received',addr,'hero_application',new.id);
  end if;
  if tg_op='INSERT' or (tg_op='UPDATE' and old.status is distinct from new.status) then
    template:=case new.status when 'documents_required' then 'application_documents' when 'needs_information' then 'application_documents' when 'reviewing' then 'application_review' when 'approved' then 'application_approved' when 'conditionally_approved' then 'application_conditional' when 'waitlisted' then 'application_waitlisted' when 'rejected' then 'application_closed' when 'withdrawn' then 'application_closed' end;
    if template is not null then perform private.sos_email_enqueue_v1('application:'||new.id||':'||new.status,template,addr,'hero_application',new.id); end if;
  end if;
  return new;
exception when others then raise warning 'S.O.S. application email queue error SQLSTATE %',SQLSTATE; return new;
end $$;
revoke all on function private.sos_email_application_v1() from public,anon,authenticated;
create trigger sos_email_application_v1 after insert or update of status,source_auth_id,source_user_id on public.sos_hero_applications for each row execute function private.sos_email_application_v1();

create or replace function private.sos_email_mission_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare t text; addr text; hero_addr text;
begin
  if not coalesce((select app_events_enabled from public.sos_email_runtime_v1 where singleton),false) then return new; end if;
  if tg_op='UPDATE' and old.status is not distinct from new.status and old.hero_id is not distinct from new.hero_id then return new; end if;
  t:=case new.status when 'requested' then 'mission_requested' when 'assigned' then 'mission_assigned' when 'completed' then 'mission_complete' when 'canceled_by_citizen' then 'mission_canceled' when 'canceled_by_hero' then 'mission_canceled' when 'canceled_by_system' then 'mission_canceled' end;
  addr:=private.sos_email_verified_address_v1(new.citizen_id);
  if t is not null then
    perform private.sos_email_enqueue_v1('mission:'||new.id||':'||t||case when t='mission_assigned' then ':'||coalesce(new.hero_id::text,'none') else '' end,t,addr,'mission',new.id,case when t in ('mission_requested','mission_assigned') then 30 else 1380 end);
  end if;
  if new.status='completed' and new.hero_id is not null then
    select private.sos_email_verified_address_v1(h.user_id) into hero_addr from public.sos_heroes h where h.id=new.hero_id and not coalesce(h.is_demo,false);
    perform private.sos_email_enqueue_v1('mission:'||new.id||':hero_complete','hero_mission_complete',hero_addr,'mission',new.id);
  end if;
  return new;
exception when others then raise warning 'S.O.S. mission email queue error SQLSTATE %',SQLSTATE; return new;
end $$;
revoke all on function private.sos_email_mission_v1() from public,anon,authenticated;
create trigger sos_email_mission_v1 after insert or update of status,hero_id on public.sos_missions for each row execute function private.sos_email_mission_v1();

create or replace function private.sos_email_payment_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare addr text; hero_addr text;
begin
 if not coalesce((select app_events_enabled from public.sos_email_runtime_v1 where singleton),false) then return new; end if;
 addr:=private.sos_email_verified_address_v1(new.citizen_id);
 if new.captured_at is not null and (tg_op='INSERT' or old.captured_at is distinct from new.captured_at) then perform private.sos_email_enqueue_v1('payment:'||new.id||':captured','payment_captured',addr,'payment',new.id); end if;
 if new.payment_status='failed' and (tg_op='INSERT' or old.payment_status is distinct from new.payment_status) then perform private.sos_email_enqueue_v1('payment:'||new.id||':failed','payment_failed',addr,'payment',new.id); end if;
 if new.payment_status in ('partially_refunded','refunded') and new.refunded_at is not null and (tg_op='INSERT' or old.payment_status is distinct from new.payment_status or old.refund_amount is distinct from new.refund_amount or old.refunded_at is null) then perform private.sos_email_enqueue_v1('payment:'||new.id||':refund:'||new.payment_status||':'||coalesce(new.refund_amount::text,'0'),'refund_update',addr,'payment',new.id); end if;
 if new.escrow_status='released_to_hero' and new.released_at is not null and (tg_op='INSERT' or old.escrow_status is distinct from new.escrow_status or old.released_at is null) then
   select private.sos_email_verified_address_v1(h.user_id) into hero_addr from public.sos_heroes h where h.id=new.hero_id and not coalesce(h.is_demo,false);
   perform private.sos_email_enqueue_v1('payment:'||new.id||':payout','payout_update',hero_addr,'payment',new.id);
 end if;
 return new;
exception when others then raise warning 'S.O.S. payment email queue error SQLSTATE %',SQLSTATE; return new;
end $$;
revoke all on function private.sos_email_payment_v1() from public,anon,authenticated;
create trigger sos_email_payment_v1 after insert or update of payment_status,escrow_status,captured_at,refunded_at,refund_amount,released_at on public.sos_payments for each row execute function private.sos_email_payment_v1();

create or replace function private.sos_email_other_v1()
returns trigger language plpgsql security definer set search_path='' as $$
declare addr text; t text;
begin
 if not coalesce((select app_events_enabled from public.sos_email_runtime_v1 where singleton),false) then return new; end if;
 addr:=private.sos_email_verified_address_v1(new.user_id);
 if tg_table_name='sos_subscriptions' then
   if tg_op='INSERT' or old.status is distinct from new.status or old.plan is distinct from new.plan then
     perform private.sos_email_enqueue_v1('membership:'||new.id||':'||coalesce(new.status,'unknown')||':'||coalesce(new.plan,'none'),'membership_update',addr,'membership',new.id);
   end if;
 elsif tg_table_name='sos_support_tickets' then
   t:=case when tg_op='INSERT' then 'support_received' when new.resolved_at is not null and old.resolved_at is distinct from new.resolved_at then 'support_resolved' end;
   if t is not null then perform private.sos_email_enqueue_v1('support:'||new.id||':'||t,t,addr,'support',new.id); end if;
 end if;
 return new;
exception when others then raise warning 'S.O.S. auxiliary email queue error SQLSTATE %',SQLSTATE; return new;
end $$;
revoke all on function private.sos_email_other_v1() from public,anon,authenticated;
create trigger sos_email_subscription_v1 after insert or update of status,plan on public.sos_subscriptions for each row execute function private.sos_email_other_v1();
create trigger sos_email_support_v1 after insert or update of resolved_at on public.sos_support_tickets for each row execute function private.sos_email_other_v1();
-- No historical backfill. No scheduler, public grant or outgoing calls in this migration.
