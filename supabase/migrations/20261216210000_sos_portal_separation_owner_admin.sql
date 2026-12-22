-- S.O.S. sign-in sides + admin levels (Dec 16, 2026)
--
-- 1. A Superhero can also use S.O.S. as a CIVILLIAN (customer). Their customer
--    requests get the same Hero-coverage check as everyone else, and S.O.S. never
--    offers or assigns a Superhero their own request.
-- 2. Admin access gets levels: one owner (the highest admin) and admins. Only the
--    owner can add or remove admins. Access can be granted to an email before that
--    person has an S.O.S. login; it takes effect once their email is confirmed.
-- 3. theKollectiveHospitality account is the owner.

-- ---------------------------------------------------------------- 1. Customer side
create or replace function private.sos_hero_owns_mission(p_hero_id uuid, p_citizen_id uuid)
returns boolean language sql stable security definer
set search_path to 'pg_catalog','public'
as $$ select exists(select 1 from public.sos_heroes h where h.id=p_hero_id and h.user_id=p_citizen_id) $$;
revoke all on function private.sos_hero_owns_mission(uuid,uuid) from public, anon, authenticated;

-- Dispatch matching: same test/real separation as before, and never the requester's own Hero profile.
create or replace function private.sos_test_match(p_citizen_id uuid, p_hero_id uuid)
returns boolean language sql stable security definer
set search_path to 'pg_catalog','public','private'
as $function$
  select private.sos_is_test_auth((select auth_id from public.sos_users where id=p_citizen_id))
       = private.sos_is_test_auth((select u.auth_id from public.sos_heroes h join public.sos_users u on u.id=h.user_id where h.id=p_hero_id))
     and not private.sos_hero_owns_mission(p_hero_id, p_citizen_id);
$function$;

-- Coverage check now applies to every active account requesting help (Superheros on
-- their CIVILLIAN side included) and never counts the requester's own Hero profile.
create or replace function private.sos_customer_request_supply_guard()
returns trigger language plpgsql security definer
set search_path to 'pg_catalog','public','private'
as $function$
declare v_citizen_id uuid; v_test boolean;
begin
 if auth.uid() is null then return new; end if;
 select id into v_citizen_id from public.sos_users where auth_id=auth.uid() and role in ('citizen','hero') and status='active' and coalesce(is_demo,false)=false limit 1;
 if v_citizen_id is null or new.citizen_id is distinct from v_citizen_id then return new; end if;
 v_test := private.sos_is_test_auth(auth.uid());
 if not exists(
   select 1 from public.sos_heroes h
   join public.sos_users u on u.id=h.user_id
   where coalesce(h.is_demo,false)=false and coalesce(u.is_demo,false)=false
     and u.auth_id is not null and u.status='active'
     and h.user_id <> v_citizen_id
     and private.sos_hero_dispatch_ready(h)
     and private.sos_is_test_auth(u.auth_id) = v_test
     and (coalesce(array_length(h.services_enabled,1),0)=0 or new.subcategory_id = any(h.services_enabled))
 ) then
   raise exception 'S.O.S. Hero coverage is not active for this service yet. No mission was created.' using errcode='P0001';
 end if;
 return new;
end;$function$;

-- Hard stop: a Superhero can never be offered or assigned their own request.
create or replace function private.sos_block_self_offer()
returns trigger language plpgsql security definer
set search_path to 'pg_catalog','public','private'
as $$
begin
  if private.sos_hero_owns_mission(new.hero_id,(select citizen_id from public.sos_missions where id=new.mission_id)) then
    raise exception 'A Superhero cannot take their own request.' using errcode='42501';
  end if;
  return new;
end $$;
drop trigger if exists sos_block_self_offer on public.sos_mission_offers;
create trigger sos_block_self_offer before insert on public.sos_mission_offers
  for each row execute function private.sos_block_self_offer();

create or replace function private.sos_block_self_assignment()
returns trigger language plpgsql security definer
set search_path to 'pg_catalog','public','private'
as $$
begin
  if new.hero_id is not null and private.sos_hero_owns_mission(new.hero_id,new.citizen_id) then
    raise exception 'A Superhero cannot take their own request.' using errcode='42501';
  end if;
  return new;
end $$;
drop trigger if exists sos_block_self_assignment on public.sos_missions;
create trigger sos_block_self_assignment before insert or update of hero_id, citizen_id on public.sos_missions
  for each row execute function private.sos_block_self_assignment();

-- ---------------------------------------------------------------- 2. Admin levels
alter table private.marketplace_operators add column if not exists access_level text not null default 'admin';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='marketplace_operators_access_level_check') then
    alter table private.marketplace_operators add constraint marketplace_operators_access_level_check check (access_level in ('owner','admin'));
  end if;
end $$;
create unique index if not exists marketplace_operators_one_owner on private.marketplace_operators ((true)) where access_level='owner' and is_active;

-- Access granted by email, applied once that email has a confirmed S.O.S. login.
create table if not exists private.marketplace_operator_grants (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  access_level text not null check (access_level in ('owner','admin')),
  is_active boolean not null default true,
  granted_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.marketplace_operator_grants enable row level security;
revoke all on private.marketplace_operator_grants from public, anon, authenticated;

create or replace function private.sos_apply_operator_grant(p_auth_id uuid)
returns void language plpgsql security definer
set search_path to 'pg_catalog','private','auth'
as $$
declare v_email text; v_confirmed boolean; g private.marketplace_operator_grants%rowtype;
begin
  select lower(email), email_confirmed_at is not null into v_email, v_confirmed from auth.users where id=p_auth_id;
  if v_email is null or not v_confirmed then return; end if;
  select * into g from private.marketplace_operator_grants where email=v_email;
  if not found then return; end if;
  if g.is_active then
    if g.access_level='owner' then
      update private.marketplace_operators set access_level='admin', updated_at=now() where access_level='owner' and auth_id<>p_auth_id;
    end if;
    insert into private.marketplace_operators(auth_id,email,display_name,is_active,access_level)
    values (p_auth_id, v_email, case when g.access_level='owner' then 'S.O.S. Owner' else 'S.O.S. Admin' end, true, g.access_level)
    on conflict (auth_id) do update set is_active=true, access_level=excluded.access_level, email=excluded.email, updated_at=now();
    -- The dispatch tools read this account label.
    update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || jsonb_build_object('sos_role','admin') where id=p_auth_id;
  else
    update private.marketplace_operators set is_active=false, updated_at=now() where auth_id=p_auth_id;
    update auth.users set raw_app_meta_data = raw_app_meta_data - 'sos_role' where id=p_auth_id and raw_app_meta_data->>'sos_role'='admin';
  end if;
end $$;
revoke all on function private.sos_apply_operator_grant(uuid) from public, anon, authenticated;

create or replace function private.sos_apply_operator_grant_trigger()
returns trigger language plpgsql security definer
set search_path to 'pg_catalog','private'
as $$ begin perform private.sos_apply_operator_grant(new.id); return new; end $$;
drop trigger if exists sos_apply_operator_grant on auth.users;
create trigger sos_apply_operator_grant after insert or update of email_confirmed_at, email on auth.users
  for each row execute function private.sos_apply_operator_grant_trigger();

-- What the signed-in person can do in Operations Command.
create or replace function public.sos_ops_my_access()
returns jsonb language sql stable security definer
set search_path to 'pg_catalog','private'
as $$
  select coalesce((select jsonb_build_object('access_level',access_level,'is_owner',access_level='owner')
    from private.marketplace_operators where auth_id=auth.uid() and is_active), jsonb_build_object('access_level',null,'is_owner',false))
$$;

-- Owner and admins can see who has access.
create or replace function public.sos_ops_team()
returns jsonb language plpgsql stable security definer
set search_path to 'pg_catalog','private','auth'
as $$
begin
  perform private.sos_network_require_operator();
  return coalesce((
    select jsonb_agg(row_to_json(t) order by t.level_rank, t.email) from (
      select coalesce(o.email,g.email) email,
             coalesce(case when o.is_active then o.access_level end, g.access_level) access_level,
             case when o.is_active then 'active' when o.auth_id is null and g.is_active then 'waiting_for_login' else 'removed' end status,
             case coalesce(o.access_level,g.access_level) when 'owner' then 0 else 1 end level_rank
      from private.marketplace_operators o
      full join private.marketplace_operator_grants g on g.email=lower(o.email)
      where coalesce(o.is_active,false) or coalesce(g.is_active,false)
    ) t), '[]'::jsonb);
end $$;

-- Only the owner can add, change or remove admins. Making someone else owner moves
-- the current owner down to admin. The owner cannot remove themselves.
create or replace function public.sos_ops_set_team_access(p_email text, p_access_level text, p_active boolean default true)
returns jsonb language plpgsql security definer
set search_path to 'pg_catalog','private','auth'
as $$
declare v_email text:=lower(btrim(coalesce(p_email,''))); v_me text; v_target uuid;
begin
  if not exists(select 1 from private.marketplace_operators where auth_id=auth.uid() and is_active and access_level='owner') then
    raise exception 'Only the S.O.S. owner can change admin access' using errcode='42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  if p_access_level not in ('owner','admin') then raise exception 'Access level must be owner or admin'; end if;
  select lower(email) into v_me from auth.users where id=auth.uid();
  if v_email=v_me and (not p_active or p_access_level<>'owner') then
    raise exception 'The owner cannot remove or lower their own access. Make someone else owner first.';
  end if;
  insert into private.marketplace_operator_grants(email,access_level,is_active,granted_by)
  values (v_email,p_access_level,p_active,auth.uid())
  on conflict (email) do update set access_level=excluded.access_level,is_active=excluded.is_active,granted_by=excluded.granted_by,updated_at=now();
  -- Existing login for this email: apply now. Otherwise it applies when they confirm their email.
  select id into v_target from auth.users where lower(email)=v_email limit 1;
  if v_target is not null then
    perform private.sos_apply_operator_grant(v_target);
  else
    update private.marketplace_operators set is_active=false, updated_at=now() where lower(email)=v_email and not p_active;
  end if;
  if p_access_level='owner' and p_active then
    update private.marketplace_operator_grants set access_level='admin', updated_at=now() where email<>v_email and access_level='owner';
  end if;
  return public.sos_ops_team();
end $$;

revoke all on function public.sos_ops_my_access() from public, anon;
revoke all on function public.sos_ops_team() from public, anon;
revoke all on function public.sos_ops_set_team_access(text,text,boolean) from public, anon;
grant execute on function public.sos_ops_my_access() to authenticated;
grant execute on function public.sos_ops_team() to authenticated;
grant execute on function public.sos_ops_set_team_access(text,text,boolean) to authenticated;

-- ---------------------------------------------------------------- 3. Owner
-- Existing admins keep their access as admins; theKollectiveHospitality becomes owner.
update private.marketplace_operators set access_level='admin' where access_level<>'admin' or access_level is null;
insert into private.marketplace_operator_grants(email,access_level,is_active)
select lower(email),'admin',true from private.marketplace_operators where is_active and email is not null
on conflict (email) do nothing;
insert into private.marketplace_operator_grants(email,access_level,is_active)
values ('thekollectivehospitality' || chr(64) || 'gmail.com','owner',true)
on conflict (email) do update set access_level='owner', is_active=true, updated_at=now();
select private.sos_apply_operator_grant(id) from auth.users where lower(email)='thekollectivehospitality' || chr(64) || 'gmail.com';
