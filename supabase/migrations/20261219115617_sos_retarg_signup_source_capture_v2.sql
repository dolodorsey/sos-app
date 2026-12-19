
create table private.sos_social_campaign_codes_v2 (
 code text primary key check(code ~ '^s-o-s-[0-9a-f]{16}$'),
 account_handle text not null check(account_handle='superheros.onstandby'),
 campaign_key text not null check(campaign_key='sos-atl-retargeting-v2'),
 funnel text not null check(funnel='provider'),
 active boolean not null default true, created_at timestamptz not null default now()
);
alter table private.sos_social_campaign_codes_v2 enable row level security;
revoke all on private.sos_social_campaign_codes_v2 from public,anon,authenticated;
grant select,insert,update on private.sos_social_campaign_codes_v2 to service_role;
create policy sos_social_codes_service_v2 on private.sos_social_campaign_codes_v2 for all to service_role using (true) with check (true);
insert into private.sos_social_campaign_codes_v2(code,account_handle,campaign_key,funnel)
values ('s-o-s-764fda07c3ea6450','superheros.onstandby','sos-atl-retargeting-v2','provider');
create table private.sos_social_signup_attribution_v2 (
 auth_user_id uuid primary key references auth.users(id) on delete cascade,
 code text not null references private.sos_social_campaign_codes_v2(code),
 captured_at timestamptz not null default now(),
 source_kind text not null default 'signup_session_claim' check(source_kind='signup_session_claim')
);
create index sos_social_signup_code_v2_idx on private.sos_social_signup_attribution_v2(code,captured_at);
alter table private.sos_social_signup_attribution_v2 enable row level security;
revoke all on private.sos_social_signup_attribution_v2 from public,anon,authenticated;
grant select on private.sos_social_signup_attribution_v2 to service_role;
create policy sos_signup_source_read_v2 on private.sos_social_signup_attribution_v2 for select to service_role using (true);
create function private.capture_sos_social_signup_source_v2() returns trigger
language plpgsql security definer set search_path=pg_catalog,private as $$
declare c text;
begin
  c:=new.raw_user_meta_data->>'sos_social_tracking_code';
  if c ~ '^s-o-s-[0-9a-f]{16}$' and exists(select 1 from private.sos_social_campaign_codes_v2 l where l.code=c and l.active) then
    insert into private.sos_social_signup_attribution_v2(auth_user_id,code,captured_at)
    values(new.id,c,new.created_at) on conflict(auth_user_id) do nothing;
  end if;
  return new;
exception when others then
  -- Attribution must never prevent account creation; do not log user identifiers.
  raise warning 'SOS source capture failed SQLSTATE %',sqlstate;
  return new;
end $$;
revoke all on function private.capture_sos_social_signup_source_v2() from public,anon,authenticated;
create trigger sos_capture_social_source_v2 after insert on auth.users for each row
when (new.raw_user_meta_data ? 'sos_social_tracking_code') execute function private.capture_sos_social_signup_source_v2();
create view public.v_sos_social_signup_daily_v2 with (security_invoker=true) as
select (u.created_at at time zone 'America/New_York')::date as report_date,c.campaign_key,c.account_handle,
count(distinct u.id) filter(where u.email_confirmed_at is not null) as confirmed_auth_registrations_with_source,
count(distinct p.id) filter(where p.status='active' and p.is_demo is not true and p.deleted_at is null and u.email_confirmed_at is not null) as confirmed_active_profile_accounts_with_source,
count(distinct a.id) filter(where u.email_confirmed_at is not null) as submitted_provider_applications_with_source,
'Actual authenticated account and application records with signup-session declared campaign; not independently verified platform click'::text evidence_class
from private.sos_social_signup_attribution_v2 r join private.sos_social_campaign_codes_v2 c on c.code=r.code join auth.users u on u.id=r.auth_user_id
left join public.sos_users p on p.auth_id=u.id
left join public.sos_hero_applications a on a.source_auth_id=u.id
group by 1,2,3;
revoke all on public.v_sos_social_signup_daily_v2 from public,anon,authenticated;
grant select on public.v_sos_social_signup_daily_v2 to service_role;
create or replace view public.v_sos_retargeting_conversion_coverage_v1 with (security_invoker=true) as
select now() checked_at,
 (select count(*) from public.sos_users where role='citizen' and status='active' and is_demo is not true and deleted_at is null) active_non_demo_civilian_accounts,
 (select count(*) from public.sos_users where role='hero' and status='active' and is_demo is not true and deleted_at is null) active_non_demo_hero_accounts,
 (select count(*) from public.sos_hero_applications) hero_application_rows,
 (select count(*) from public.sos_hero_application_sla_watch where source_attributed) hero_application_rows_with_any_source_attribution,
 (select count(*) from public.sos_waitlist) waitlist_rows,
 (select count(*) from public.sos_waitlist where lower(trim(coalesce(utm_source,'')))=any(array['instagram','facebook','tiktok','ig','fb','meta']) and nullif(trim(utm_campaign),'') is not null) waitlist_rows_with_social_campaign_utm,
 (select count(*) from public.sos_provider_applications) legacy_provider_application_rows,
 false user_registration_social_attribution_supported,
 false app_install_tracking_verified,
 false external_execution_authorized,
 (select count(*) from public.sos_users where role='citizen' and is_demo is not true and deleted_at is null and (created_at at time zone 'America/New_York')::date=(now() at time zone 'America/New_York')::date) civilian_profile_registrations_today,
 (select count(*) from public.sos_users where role='hero' and is_demo is not true and deleted_at is null and (created_at at time zone 'America/New_York')::date=(now() at time zone 'America/New_York')::date) superhero_profile_registrations_today,
 (select count(*) from public.sos_hero_applications where (submitted_at at time zone 'America/New_York')::date=(now() at time zone 'America/New_York')::date) provider_applications_today,
 true registration_source_capture_backend_ready,
 (select coalesce(sum(confirmed_auth_registrations_with_source),0)::bigint from public.v_sos_social_signup_daily_v2) confirmed_auth_registrations_with_signup_source,
 (select coalesce(sum(submitted_provider_applications_with_source),0)::bigint from public.v_sos_social_signup_daily_v2) provider_applications_with_signup_source,
 (select coalesce(jsonb_agg(to_jsonb(v) order by report_date),'[]'::jsonb) from public.v_sos_social_signup_daily_v2 v where report_date>=(now() at time zone 'America/New_York')::date-6) signup_source_daily_7d;
revoke all on public.v_sos_retargeting_conversion_coverage_v1 from public,anon,authenticated;
grant select on public.v_sos_retargeting_conversion_coverage_v1 to service_role;
