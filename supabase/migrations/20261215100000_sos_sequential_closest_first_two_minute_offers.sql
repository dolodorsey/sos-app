-- Uber-style sequential dispatch (Dec 15, 2026) — APPLIED LIVE.
-- The single closest SUPERHERO gets the job with 2 minutes to accept or decline.
-- Decline hands it to the next closest immediately; no answer in 2 minutes expires
-- the offer and the minute ticker hands it on. Radius widens automatically to 50 miles,
-- then the customer gets a "still searching" alert. Heroes get a push on every offer;
-- customers get pushes for accepted / on the way / arrived / working / completed.

-- First offer, the moment the customer requests: one Hero, the closest, 120s.
create or replace function public.sos_auto_dispatch_customer_mission(p_mission_id uuid, p_requester_auth_id uuid, p_offer_limit integer DEFAULT 3, p_radius_miles double precision DEFAULT 15, p_expires_seconds integer DEFAULT 120)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'pg_catalog', 'public'
as $function$
declare v_mission public.sos_missions%rowtype; v_candidate record; v_offer_id uuid;
begin
  if current_user not in ('postgres','service_role','supabase_admin') then raise exception 'Server role required' using errcode='42501'; end if;
  if p_requester_auth_id is null then raise exception 'Requester identity required'; end if;
  if p_radius_miles<=0 or p_radius_miles>50 then raise exception 'Radius must be greater than 0 and no more than 50 miles'; end if;
  select m.* into v_mission from public.sos_missions m join public.sos_users u on u.id=m.citizen_id where m.id=p_mission_id and u.auth_id=p_requester_auth_id for update;
  if not found then raise exception 'Mission not found' using errcode='P0002'; end if;
  if v_mission.status not in ('requested','matching') or v_mission.hero_id is not null then raise exception 'Mission is not available for dispatch'; end if;
  if v_mission.pickup_lat is null or v_mission.pickup_lng is null or v_mission.subcategory_id is null then raise exception 'Mission requires location and service before dispatch'; end if;

  -- Sequential: exactly one offer at a time, to the closest Hero, 2 minutes to answer.
  for v_candidate in
    select * from public.sos_rank_nearby_heroes(v_mission.pickup_lat,v_mission.pickup_lng,p_radius_miles,v_mission.subcategory_id) ranked_hero
    where private.sos_test_match(v_mission.citizen_id, ranked_hero.hero_id)
    order by ranked_hero.distance_miles asc, ranked_hero.match_score desc
    limit 1
  loop
    v_offer_id:=public.sos_offer_mission_to_hero(p_mission_id,v_candidate.hero_id,v_candidate.eta_minutes,120,null);
    update public.sos_mission_offers set score=v_candidate.match_score,distance_miles=v_candidate.distance_miles where id=v_offer_id;
  end loop;
  if v_offer_id is null then
    insert into public.sos_mission_events(mission_id,event_type,old_status,new_status,payload,actor) values(p_mission_id,'system_note',v_mission.status,v_mission.status,jsonb_build_object('dispatch_result','no_hero_available_yet','radius_miles',p_radius_miles,'source','automatic_customer_dispatch'),'system');
    return jsonb_build_object('mission_id',p_mission_id,'result','no_verified_heroes_available','offer_count',0,'assignment_confirmed',false);
  end if;
  insert into public.sos_mission_events(mission_id,event_type,old_status,new_status,payload,actor) values(p_mission_id,'system_note',v_mission.status,'matching',jsonb_build_object('dispatch_result','closest_hero_offered','offer_id',v_offer_id,'expires_seconds',120,'radius_miles',p_radius_miles,'source','automatic_customer_dispatch'),'system');
  return jsonb_build_object('mission_id',p_mission_id,'result','quality_ranked_offers_created','offer_count',1,'offer_ids',jsonb_build_array(v_offer_id),'assignment_confirmed',false);
end;
$function$;

-- Re-dispatch (minute ticker + instant hand-off): one Hero at a time, 2 minutes each.
do $$
declare d text;
begin
  select pg_get_functiondef('private.sos_dispatch_one_mission(uuid)'::regprocedure) into d;
  if position('limit 3' in d) > 0 then
    d := replace(d, 'limit 3', 'limit 1');
    d := replace(d, 'public.sos_offer_mission_to_hero(m.id,c.hero_id,c.eta_minutes,60,null)', 'public.sos_offer_mission_to_hero(m.id,c.hero_id,c.eta_minutes,120,null)');
    d := replace(d, '''expires_seconds'',60', '''expires_seconds'',120');
    execute d;
  elsif position('limit 1' in d) = 0 then
    raise exception 'sos_dispatch_one_mission wave size not recognized';
  end if;
end $$;

-- A decline hands the job to the next closest Hero immediately.
create or replace function public.sos_decline_mission_offer(p_offer_id uuid, p_reason text DEFAULT NULL::text)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare v_hero_id uuid:=public.sos_current_hero_id(); v_count integer; v_mission_id uuid;
begin
  if (select auth.uid()) is null or v_hero_id is null then raise exception 'Authenticated Hero required' using errcode='42501'; end if;
  update public.sos_mission_offers set status='declined',responded_at=now(),decline_reason=nullif(trim(p_reason),'')
   where id=p_offer_id and hero_id=v_hero_id and status='pending'
  returning mission_id into v_mission_id;
  get diagnostics v_count=row_count;
  if v_count=1 and v_mission_id is not null then
    begin
      perform private.sos_dispatch_one_mission(v_mission_id);
    exception when others then
      null; -- the minute ticker is the safety net
    end;
  end if;
  return v_count=1;
end $function$;
