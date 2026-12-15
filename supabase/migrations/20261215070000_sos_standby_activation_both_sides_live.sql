-- Both sides live (Dec 15, 2026): every SUPERHERO who has applied and has an
-- account is activated on standby so they can go on patrol and receive the
-- closest jobs. Background check / license review still run later (14-day
-- packet); this does NOT mark those checks as passed. It records a separate
-- standby activation instead, so the real verification flags stay truthful.
-- No applicant is contacted: application status is not changed, so no
-- status notification or operator alert fires.

alter table public.sos_heroes
  add column if not exists standby_activated_at timestamptz,
  add column if not exists standby_activation_source text;

comment on column public.sos_heroes.standby_activated_at is
  'Set when a Hero is activated on standby before full verification. Lets them patrol and receive offers. Clear it to pull them off.';

-- One rule for "can take jobs": fully verified, or activated on standby.
create or replace function private.sos_hero_dispatch_ready(h public.sos_heroes)
returns boolean
language sql
stable
set search_path to 'pg_catalog', 'public'
as $$
  select h.standby_activated_at is not null
      or (h.verification_status = 'verified'
          and coalesce(h.license_verified, false)
          and coalesce(h.insurance_verified, false)
          and coalesce(h.background_cleared, false)
          and coalesce(h.id_verified, false)
          and coalesce(h.test_mission_passed, false));
$$;

create or replace function public.sos_set_hero_presence(p_on_duty boolean, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision, p_zone_id uuid DEFAULT NULL::uuid, p_device_session_id text DEFAULT NULL::text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'pg_catalog', 'public'
as $function$
declare v_hero public.sos_heroes%rowtype; v_shift_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select h.* into v_hero from public.sos_heroes h join public.sos_users u on u.id=h.user_id
  where u.auth_id=(select auth.uid()) and u.status='active' for update;
  if not found then raise exception 'Active Hero account required' using errcode='42501'; end if;

  if p_on_duty then
    if p_lat is null or p_lat not between -90 and 90 or p_lng is null or p_lng not between -180 and 180 then raise exception 'Fresh GPS coordinates are required to go on duty'; end if;
    if not private.sos_hero_dispatch_ready(v_hero) then
      raise exception 'Hero verification is incomplete';
    end if;
    if v_hero.standby_activated_at is null
       and exists(select 1 from public.sos_hero_verification_checks where hero_id=v_hero.id and required and status<>'passed') then
      raise exception 'Hero verification checklist is incomplete';
    end if;

    insert into public.sos_hero_shift_sessions(hero_id,zone_id,start_lat,start_lng,last_lat,last_lng,device_session_id)
    values(v_hero.id,p_zone_id,p_lat,p_lng,p_lat,p_lng,left(nullif(p_device_session_id,''),200))
    on conflict(hero_id) where ended_at is null do update set
      zone_id=excluded.zone_id,last_heartbeat_at=now(),last_lat=excluded.last_lat,last_lng=excluded.last_lng,
      device_session_id=coalesce(excluded.device_session_id,public.sos_hero_shift_sessions.device_session_id)
    returning id into v_shift_id;

    update public.sos_heroes set on_duty=true,last_lat=p_lat,last_lng=p_lng,last_gps_at=now(),updated_at=now() where id=v_hero.id;

    insert into public.sos_mission_live_positions(mission_id,hero_id,lat,lng,updated_at)
    select m.id,v_hero.id,p_lat,p_lng,now()
    from public.sos_missions m
    where m.hero_id=v_hero.id and m.status in ('assigned','en_route','on_site','working')
    on conflict(mission_id) do update set hero_id=excluded.hero_id,lat=excluded.lat,lng=excluded.lng,updated_at=excluded.updated_at;

    return jsonb_build_object('hero_id',v_hero.id,'on_duty',true,'shift_id',v_shift_id,'presence_expires_at',now()+interval '15 minutes');
  end if;

  update public.sos_hero_shift_sessions set ended_at=now(),end_reason='hero_off_duty',last_heartbeat_at=now() where hero_id=v_hero.id and ended_at is null;
  update public.sos_heroes set on_duty=false,updated_at=now() where id=v_hero.id;
  delete from public.sos_mission_live_positions lp using public.sos_missions m where lp.mission_id=m.id and m.hero_id=v_hero.id and m.status not in ('assigned','en_route','on_site','working');
  return jsonb_build_object('hero_id',v_hero.id,'on_duty',false);
end;
$function$;

create or replace function public.sos_rank_nearby_heroes(p_lat double precision, p_lng double precision, p_radius_miles double precision DEFAULT 15, p_subcategory text DEFAULT NULL::text)
 returns table(hero_id uuid, user_id uuid, rating numeric, level text, distance_miles double precision, eta_minutes integer, lat double precision, lng double precision, match_score numeric)
 language plpgsql
 set search_path to 'public', 'private', 'pg_temp'
as $function$
begin
  if p_lat is null or p_lat < -90 or p_lat > 90 then raise exception 'Invalid latitude'; end if;
  if p_lng is null or p_lng < -180 or p_lng > 180 then raise exception 'Invalid longitude'; end if;
  if p_radius_miles is null or p_radius_miles<=0 or p_radius_miles>50 then raise exception 'Radius must be greater than 0 and no more than 50 miles'; end if;

  return query
  with candidates as (
    select h.*,
      (public.st_distancesphere(public.st_makepoint(h.last_lng,h.last_lat),public.st_makepoint(p_lng,p_lat))/1609.344) as dist,
      case when h.last_gps_at>=now()-interval '2 minutes' then 100::numeric
           when h.last_gps_at>=now()-interval '5 minutes' then 90::numeric else 70::numeric end freshness,
      case when h.level in ('elite','black','captain') then 100::numeric
           when h.level in ('pro','senior') then 85::numeric else 65::numeric end level_score
    from public.sos_heroes h
    join public.sos_users u on u.id=h.user_id
    where h.on_duty=true
      and private.sos_hero_dispatch_ready(h)
      and h.is_demo=false and u.is_demo=false
      and u.status='active' and u.auth_id is not null
      and nullif(trim(coalesce(u.phone,'')),'') is not null
      and h.last_lat is not null and h.last_lng is not null
      and h.last_gps_at>=now()-interval '15 minutes'
      and public.st_distancesphere(public.st_makepoint(h.last_lng,h.last_lat),public.st_makepoint(p_lng,p_lat))<=p_radius_miles*1609.344
      and (p_subcategory is null or p_subcategory=any(h.services_enabled))
  )
  select c.id,c.user_id,c.rating,c.level,round(c.dist::numeric,1)::double precision,
         private.marketplace_road_eta_minutes(c.dist::numeric,now()),c.last_lat,c.last_lng,
         round((
           c.freshness*0.20
           + least(100,greatest(0,coalesce(c.completion_rate,100)))*0.20
           + least(100,greatest(0,coalesce(c.on_time_rate,100)))*0.15
           + least(100,greatest(0,coalesce(c.rating,5)/5*100))*0.15
           + c.level_score*0.10
           + case when c.total_missions>=25 then 100 when c.total_missions>=10 then 85 when c.total_missions>=3 then 70 else 55 end*0.15
           + greatest(0,100-(c.dist/p_radius_miles)*100)::numeric*0.05
         ),1)
  from candidates c
  order by 9 desc,5 asc
  limit 10;
end;
$function$;

-- Turn an application into a Hero account on standby. Silent: the
-- application's status is left as it is, so nothing is sent to the applicant.
create or replace function private.sos_standby_activate_application(p_application_id uuid)
returns uuid
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $function$
declare
  a public.sos_hero_applications%rowtype;
  u public.sos_users%rowtype;
  h public.sos_heroes%rowtype;
  v_services text[];
begin
  select * into a from public.sos_hero_applications where id = p_application_id for update;
  if not found or a.source_auth_id is null or a.status in ('rejected','withdrawn') then return null; end if;

  -- Only the five launch services take jobs right now.
  select coalesce(array_agg(distinct k), '{}') into v_services
  from (
    select coalesce(public.sos_service_key(s), s) k
    from unnest(coalesce(nullif(a.launch_services, '{}'), a.services_requested, '{}')) s
  ) x
  where k in ('tow','fuel','jump','flat','lockout');

  select * into u from public.sos_users where auth_id = a.source_auth_id limit 1;
  if not found then
    insert into public.sos_users(auth_id,role,first_name,last_name,phone,email,status,city,state,is_demo,referral_code)
    values(a.source_auth_id,'hero',a.first_name,a.last_name,a.phone,lower(a.email),'active',a.city,a.state,false,lower(substring(md5(a.id::text) from 1 for 8)))
    returning * into u;
  elsif u.role = 'citizen' and not exists (select 1 from public.sos_missions m where m.citizen_id = u.id) then
    update public.sos_users set role = 'hero', phone = coalesce(nullif(phone,''), a.phone), status = 'active' where id = u.id returning * into u;
  end if;

  select * into h from public.sos_heroes where user_id = u.id limit 1;
  if not found then
    insert into public.sos_heroes(user_id,zone,services_enabled,tools_available,vehicle_type,vehicle_make,vehicle_model,vehicle_year,
      license_verified,insurance_verified,background_cleared,id_verified,test_mission_passed,
      verification_status,on_duty,is_demo,payout_method,standby_activated_at,standby_activation_source)
    values(u.id, coalesce(array_to_string(a.service_zones, ', '), nullif(concat_ws(', ', a.city, a.state), '')),
      v_services,a.tools_available,a.vehicle_type,a.vehicle_make,a.vehicle_model,a.vehicle_year,
      false,false,false,false,false,'pending',false,false,null,now(),'application_standby')
    returning * into h;
  elsif h.standby_activated_at is null then
    update public.sos_heroes set standby_activated_at = now(), standby_activation_source = 'application_standby',
      services_enabled = case when coalesce(array_length(services_enabled,1),0) = 0 then v_services else services_enabled end
    where id = h.id returning * into h;
  end if;

  update public.sos_hero_applications
  set source_user_id = u.id, source_hero_id = h.id
  where id = a.id and (source_user_id is distinct from u.id or source_hero_id is distinct from h.id);

  return h.id;
end;
$function$;

revoke all on function private.sos_standby_activate_application(uuid) from public, anon, authenticated;

-- From now on: the moment an applicant's account is linked, they are on standby.
create or replace function private.sos_standby_activate_application_trigger()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $function$
begin
  if new.source_auth_id is not null and new.source_hero_id is null then
    perform private.sos_standby_activate_application(new.id);
  end if;
  return null;
end;
$function$;

drop trigger if exists sos_hero_application_standby_activate on public.sos_hero_applications;
create trigger sos_hero_application_standby_activate
  after insert or update of source_auth_id on public.sos_hero_applications
  for each row execute function private.sos_standby_activate_application_trigger();

-- Activate everyone who already applied with an account.
select private.sos_standby_activate_application(id)
from public.sos_hero_applications
where source_auth_id is not null and status not in ('rejected','withdrawn');
