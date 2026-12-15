-- Job offers go to any Hero who can take jobs (fully verified, or on standby).
-- Found by the end-to-end test: offers still required full verification.
do $$
declare d text;
begin
  select pg_get_functiondef('public.sos_offer_mission_to_hero(uuid,uuid,integer,integer,numeric)'::regprocedure) into d;
  if position('where h.id=p_hero_id and h.verification_status=''verified'' and coalesce(h.on_duty,false)' in d) > 0 then
    d := replace(d, 'where h.id=p_hero_id and h.verification_status=''verified'' and coalesce(h.on_duty,false)',
                    'where h.id=p_hero_id and private.sos_hero_dispatch_ready(h) and coalesce(h.on_duty,false)');
    d := replace(d, 'Hero is not verified, authenticated, real, and on duty', 'Hero is not cleared to take jobs, authenticated, real, and on duty');
    execute d;
  elsif position('private.sos_hero_dispatch_ready(h)' in d) = 0 then
    raise exception 'sos_offer_mission_to_hero check not recognized';
  end if;
end $$;
