-- Both sides live, part 2 (Dec 15, 2026)
-- 1. Customer requests were blocked unless a fully verified Hero existed.
--    The guard and the public coverage now count Heroes who can take jobs
--    (fully verified, or activated on standby).
-- 2. Closest Heroes get the offer first (Uber-style). Quality is the tie-breaker.
-- 3. Admin: live marketplace overview + put a Hero on / take a Hero off standby.

-- 1a. Request guard
create or replace function private.sos_customer_request_supply_guard()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'pg_catalog', 'public', 'private'
as $function$
declare v_citizen_id uuid; v_test boolean;
begin
 if auth.uid() is null then return new; end if;
 select id into v_citizen_id from public.sos_users where auth_id=auth.uid() and role='citizen' and status='active' and coalesce(is_demo,false)=false limit 1;
 if v_citizen_id is null or new.citizen_id is distinct from v_citizen_id then return new; end if;
 v_test := private.sos_is_test_auth(auth.uid());
 if not exists(
   select 1 from public.sos_heroes h
   join public.sos_users u on u.id=h.user_id
   where coalesce(h.is_demo,false)=false and coalesce(u.is_demo,false)=false
     and u.auth_id is not null and u.status='active'
     and private.sos_hero_dispatch_ready(h)
     and private.sos_is_test_auth(u.auth_id) = v_test
     and (coalesce(array_length(h.services_enabled,1),0)=0 or new.subcategory_id = any(h.services_enabled))
 ) then
   raise exception 'S.O.S. Hero coverage is not active for this service yet. No mission was created.' using errcode='P0001';
 end if;
 return new;
end;$function$;

-- 1b. Public coverage (drives which services customers can tap)
create or replace function public.sos_public_service_coverage()
 returns table(service_id text, service_name text, has_verified_supply boolean, verified_supply_count bigint)
 language sql
 stable security definer
 set search_path to 'pg_catalog', 'public', 'auth', 'private'
as $function$
  select s.id, s.name, (count(h.id) > 0), count(h.id)::bigint
  from public.sos_subcategories s
  left join public.sos_heroes h
    on s.id = any(h.services_enabled)
   and coalesce(h.is_demo,false) = false
   and (
     h.standby_activated_at is not null
     or (h.verification_status = 'verified'
         and coalesce(h.id_verified,false) and coalesce(h.background_cleared,false)
         and coalesce(h.license_verified,false) and coalesce(h.insurance_verified,false)
         and coalesce(h.test_mission_passed,false)
         and ((h.stripe_connect_api_version = 'v2' and h.stripe_transfer_status = 'active')
              or exists(select 1 from public.sos_hero_payout_profiles pp where pp.hero_id=h.id and pp.payout_preference='mailed_check' and pp.tax_form_status='received')))
   )
   and exists(select 1 from public.sos_users u where u.id=h.user_id and coalesce(u.is_demo,false)=false and u.status='active' and u.auth_id is not null
              and not private.sos_is_test_auth(u.auth_id))
  where s.is_active
  group by s.id, s.name;
$function$;

-- 2. Closest first
do $$
declare d text;
begin
  select pg_get_functiondef('public.sos_rank_nearby_heroes(double precision,double precision,double precision,text)'::regprocedure) into d;
  if position('order by 9 desc,5 asc' in d) > 0 then
    execute replace(d, 'order by 9 desc,5 asc', 'order by 5 asc,9 desc');
  elsif position('order by 5 asc,9 desc' in d) = 0 then
    raise exception 'sos_rank_nearby_heroes ordering not recognized';
  end if;

  select pg_get_functiondef('private.sos_dispatch_one_mission(uuid)'::regprocedure) into d;
  if position('order by ranked.match_score desc,ranked.distance_miles asc' in d) > 0 then
    execute replace(d, 'order by ranked.match_score desc,ranked.distance_miles asc', 'order by ranked.distance_miles asc,ranked.match_score desc');
  elsif position('order by ranked.distance_miles asc,ranked.match_score desc' in d) = 0 then
    raise exception 'sos_dispatch_one_mission ordering not recognized';
  end if;
end $$;

-- 3a. Admin: live marketplace
create or replace function public.sos_ops_marketplace_live()
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $$
declare v jsonb; v_day timestamptz := date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York';
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Marketplace operator access required' using errcode='42501'; end if;
  with missions as (
    select m.*, cu.first_name||' '||coalesce(left(cu.last_name,1)||'.','') customer_name, cu.phone customer_phone,
           hu.first_name||' '||coalesce(left(hu.last_name,1)||'.','') hero_name,
           private.sos_is_test_auth(cu.auth_id) is_test
    from public.sos_missions m
    join public.sos_users cu on cu.id=m.citizen_id and coalesce(cu.is_demo,false)=false
    left join public.sos_heroes h on h.id=m.hero_id
    left join public.sos_users hu on hu.id=h.user_id
  ), heroes as (
    select h.*, u.first_name, u.last_name, u.phone, private.sos_is_test_auth(u.auth_id) is_test, private.sos_hero_dispatch_ready(h) ready
    from public.sos_heroes h join public.sos_users u on u.id=h.user_id
    where not h.is_demo and not coalesce(u.is_demo,false) and u.status='active'
  )
  select jsonb_build_object(
    'generated_at',now(),
    'counts',jsonb_build_object(
      'customers',(select count(*) from public.sos_users where role='citizen' and status='active' and coalesce(is_demo,false)=false and deleted_at is null and not private.sos_is_test_auth(auth_id)),
      'customers_new_7d',(select count(*) from public.sos_users where role='citizen' and status='active' and coalesce(is_demo,false)=false and deleted_at is null and created_at>=now()-interval '7 days' and not private.sos_is_test_auth(auth_id)),
      'heroes_ready',(select count(*) from heroes where ready and not is_test),
      'heroes_verified',(select count(*) from heroes where verification_status='verified' and not is_test),
      'heroes_standby',(select count(*) from heroes where standby_activated_at is not null and not is_test),
      'heroes_on_duty',(select count(*) from heroes where on_duty and last_gps_at>=now()-interval '15 minutes'),
      'missions_open',(select count(*) from missions where status in ('requested','matching','assigned','en_route','on_site','working')),
      'missions_unmatched',(select count(*) from missions where hero_id is null and status in ('requested','matching')),
      'missions_today',(select count(*) from missions where created_at>=v_day),
      'completed_today',(select count(*) from missions where status='completed' and completed_at>=v_day),
      'offers_pending',(select count(*) from public.sos_mission_offers where status='pending' and coalesce(expires_at,now()+interval '1 second')>now())),
    'missions',(select coalesce(jsonb_agg(jsonb_build_object(
        'id',x.id,'status',x.status,'service',coalesce(x.requested_service_name,x.subcategory_id),'address',x.pickup_address,
        'customer',x.customer_name,'customer_phone',x.customer_phone,'hero',x.hero_name,'is_test',x.is_test,'created_at',x.created_at,
        'accepted_at',x.accepted_at,'completed_at',x.completed_at,'eta_minutes',x.eta_minutes,
        'price',coalesce(x.final_price,x.estimated_price),'radius_miles',x.dispatch_radius_miles,'dispatch_attempts',x.dispatch_attempts,
        'offers',(select jsonb_build_object('total',count(*),'pending',count(*) filter (where o.status='pending'),
                   'declined',count(*) filter (where o.status='declined'),'expired',count(*) filter (where o.status='expired'),
                   'nearest_miles',min(o.distance_miles))
                  from public.sos_mission_offers o where o.mission_id=x.id)
      ) order by case when x.status in ('requested','matching') then 0 when x.status in ('assigned','en_route','on_site','working') then 1 else 2 end, x.created_at desc),'[]'::jsonb)
      from (select * from missions order by created_at desc limit 100) x),
    'heroes',(select coalesce(jsonb_agg(jsonb_build_object('hero_id',h.id,'name',h.first_name||' '||coalesce(left(h.last_name,1)||'.',''),
        'phone',h.phone,'zone',h.zone,'services',h.services_enabled,'on_duty',h.on_duty and h.last_gps_at>=now()-interval '15 minutes',
        'last_gps_at',h.last_gps_at,'verification',h.verification_status,'standby',h.standby_activated_at is not null,
        'standby_at',h.standby_activated_at,'ready',h.ready,'is_test',h.is_test,
        'missions',h.total_missions,'rating',h.rating)
        order by (h.on_duty and h.last_gps_at>=now()-interval '15 minutes') desc, h.standby_activated_at desc nulls last, h.first_name),'[]'::jsonb)
      from heroes h)
  ) into v;
  return v;
end $$;

-- 3b. Admin: put a Hero on standby or take them off (silent, no message sent)
create or replace function public.sos_ops_set_hero_standby(p_hero_id uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','public','private' as $$
declare h public.sos_heroes;
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Marketplace operator access required' using errcode='42501'; end if;
  update public.sos_heroes
     set standby_activated_at = case when p_on then coalesce(standby_activated_at, now()) else null end,
         standby_activation_source = case when p_on then coalesce(standby_activation_source, 'operator') else null end,
         on_duty = case when p_on then on_duty else false end,
         updated_at = now()
   where id = p_hero_id and not is_demo
  returning * into h;
  if not found then raise exception 'Hero not found'; end if;
  if not p_on then
    update public.sos_hero_shift_sessions set ended_at=now(), end_reason='operator', last_heartbeat_at=now()
     where hero_id=p_hero_id and ended_at is null;
  end if;
  return jsonb_build_object('hero_id',h.id,'standby',h.standby_activated_at is not null,'ready',private.sos_hero_dispatch_ready(h));
end $$;

revoke all on function public.sos_ops_marketplace_live() from public, anon;
revoke all on function public.sos_ops_set_hero_standby(uuid,boolean) from public, anon;
grant execute on function public.sos_ops_marketplace_live() to authenticated;
grant execute on function public.sos_ops_set_hero_standby(uuid,boolean) to authenticated;
