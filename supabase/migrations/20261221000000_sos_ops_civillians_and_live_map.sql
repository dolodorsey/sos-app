-- S.O.S. admin: live marketplace now also returns every CIVILLIAN (customer) account
-- with live status (open request, last sign-in, requests) and map coordinates for
-- SUPERHEROS (last GPS) and customer requests (pickup point). Operators only; the founder
-- dashboard reads the same snapshot through the sos-admin-users bridge (service role).
create or replace function public.sos_ops_marketplace_snapshot_service()
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $$
declare v jsonb; v_day timestamptz := date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York';
begin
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
        'price',coalesce(x.final_price,x.estimated_price),'lat',x.pickup_lat,'lng',x.pickup_lng,'radius_miles',x.dispatch_radius_miles,'dispatch_attempts',x.dispatch_attempts,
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
        'missions',h.total_missions,'rating',h.rating,
        'lat',h.last_lat,'lng',h.last_lng)
        order by (h.on_duty and h.last_gps_at>=now()-interval '15 minutes') desc, h.standby_activated_at desc nulls last, h.first_name),'[]'::jsonb)
      from heroes h),
    'civillians',(select coalesce(jsonb_agg(c order by c->>'sort_key' desc),'[]'::jsonb) from (
      select jsonb_build_object(
        'user_id',u.id,
        'name',nullif(trim(coalesce(u.first_name,'')||' '||coalesce(u.last_name,'')),''),
        'email',u.email,'phone',u.phone,'city',u.city,
        'joined_at',u.created_at,
        'last_sign_in_at',au.last_sign_in_at,
        'email_confirmed',au.email_confirmed_at is not null,
        'status',u.status,
        'is_test',private.sos_is_test_auth(u.auth_id),
        'is_hero',exists(select 1 from public.sos_heroes h2 join public.sos_users u2 on u2.id=h2.user_id where u2.auth_id=u.auth_id and not h2.is_demo),
        'requests',(select count(*) from public.sos_missions m where m.citizen_id=u.id),
        'completed',(select count(*) from public.sos_missions m where m.citizen_id=u.id and m.status='completed'),
        'last_request_at',(select max(m.created_at) from public.sos_missions m where m.citizen_id=u.id),
        'open_request',(select jsonb_build_object('status',m.status,'service',coalesce(m.requested_service_name,m.subcategory_id),'address',m.pickup_address,'created_at',m.created_at,'lat',m.pickup_lat,'lng',m.pickup_lng)
                        from public.sos_missions m where m.citizen_id=u.id and m.status in ('requested','matching','assigned','en_route','on_site','working') order by m.created_at desc limit 1),
        'sort_key',greatest(u.created_at,coalesce(au.last_sign_in_at,u.created_at),coalesce((select max(m.created_at) from public.sos_missions m where m.citizen_id=u.id),u.created_at))::text
      ) c
      from public.sos_users u left join auth.users au on au.id=u.auth_id
      where u.role='citizen' and u.deleted_at is null and coalesce(u.is_demo,false)=false
      order by u.created_at desc limit 1000) s)
  ) into v;
  return v;
end $$;

-- The snapshot itself has no caller check: only the service role may run it (the founder
-- dashboard reaches it through the sos-admin-users bridge, which checks its own key).
revoke all on function public.sos_ops_marketplace_snapshot_service() from public, anon, authenticated;
grant execute on function public.sos_ops_marketplace_snapshot_service() to service_role;

-- Operators in the S.O.S. admin page: same snapshot behind the operator check.
create or replace function public.sos_ops_marketplace_live()
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $$
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Marketplace operator access required' using errcode='42501'; end if;
  return public.sos_ops_marketplace_snapshot_service();
end $$;
revoke all on function public.sos_ops_marketplace_live() from public, anon;
grant execute on function public.sos_ops_marketplace_live() to authenticated;
