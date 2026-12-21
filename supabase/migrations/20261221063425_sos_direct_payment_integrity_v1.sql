create function public.sos_direct_payment_match_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare b public.sos_direct_bookings;
begin
select * into b from public.sos_direct_bookings where id=new.booking_id and hero_id=new.hero_id for update;
if b.id is null or b.amount_cents is distinct from new.amount_cents or b.status not in ('quoted','confirmed','in_progress','completed') then raise exception 'Booking amount or status mismatch'; end if;
if TG_OP='UPDATE' and (old.amount_cents<>new.amount_cents or old.hero_id<>new.hero_id or old.booking_id<>new.booking_id or old.mode<>new.mode or old.stripe_connect_id<>new.stripe_connect_id) then raise exception 'Payment identity locked';end if;
return new;
end $$;
create trigger sos_direct_payment_match before insert or update on public.sos_direct_payments for each row execute function public.sos_direct_payment_match_v1();
create function public.sos_direct_booking_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
if new.hero_id<>old.hero_id then raise exception 'Provider assignment locked';end if;
if (new.amount_cents is distinct from old.amount_cents or new.status='cancelled') and exists(select 1 from public.sos_direct_payments where booking_id=old.id) then raise exception 'Payment started; quote and cancellation locked';end if;
return new;
end $$;
create trigger sos_direct_booking_guard before update on public.sos_direct_bookings for each row execute function public.sos_direct_booking_guard_v1();
revoke all on function public.sos_direct_payment_match_v1(),public.sos_direct_booking_guard_v1() from public,anon,authenticated;
create policy service_role_direct_config on public.sos_direct_config for all to service_role using(true) with check(true);
create policy service_role_direct_profiles on public.sos_direct_profiles for all to service_role using(true) with check(true);
create policy service_role_direct_bookings on public.sos_direct_bookings for all to service_role using(true) with check(true);
create policy service_role_direct_payments on public.sos_direct_payments for all to service_role using(true) with check(true);
create policy service_role_direct_events on public.sos_direct_events for all to service_role using(true) with check(true);
