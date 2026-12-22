create index sos_direct_booking_source_rate_idx on public.sos_direct_bookings(hero_id,source,created_at desc);
create function public.sos_direct_link_rate_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
if new.source='provider_link' then
perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.hero_id::text,0));
if (select count(*) from public.sos_direct_bookings where hero_id=new.hero_id and source='provider_link' and created_at>=now()-interval '1 hour')>=25 then raise exception 'Provider booking request rate exceeded';end if;
end if;
return new;
end $$;
create trigger sos_direct_link_rate_guard before insert on public.sos_direct_bookings for each row execute function public.sos_direct_link_rate_guard_v1();
revoke all on function public.sos_direct_link_rate_guard_v1() from public,anon,authenticated;
