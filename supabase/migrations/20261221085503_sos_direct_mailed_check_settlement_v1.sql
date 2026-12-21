alter table public.sos_direct_payments add column settlement_type text not null default 'stripe_connect' check(settlement_type in ('stripe_connect','mailed_check'));
alter table public.sos_direct_payments alter column stripe_connect_id drop not null;
alter table public.sos_direct_payments add constraint sos_direct_settlement_destination_ck check((settlement_type='stripe_connect' and stripe_connect_id is not null) or (settlement_type='mailed_check' and stripe_connect_id is null));
create or replace function public.sos_direct_payment_match_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare b public.sos_direct_bookings;
begin
select * into b from public.sos_direct_bookings where id=new.booking_id and hero_id=new.hero_id for update;
if b.id is null or b.amount_cents is distinct from new.amount_cents or b.status not in ('quoted','confirmed','in_progress','completed') then raise exception 'Booking amount or status mismatch'; end if;
if TG_OP='UPDATE' and (old.amount_cents<>new.amount_cents or old.hero_id<>new.hero_id or old.booking_id<>new.booking_id or old.mode<>new.mode or old.stripe_connect_id is distinct from new.stripe_connect_id or old.settlement_type<>new.settlement_type) then raise exception 'Payment identity locked';end if;
return new;
end $$;
create table public.sos_direct_check_payouts(
booking_id uuid primary key references public.sos_direct_payments(booking_id),
hero_id uuid not null references public.sos_heroes(id),
mode text not null check(mode in ('test','live')),
amount_cents bigint not null check(amount_cents>=0),
status text not null check(status in ('awaiting_completion','ready_for_review','held_dispute','refunded','review_required','mailed')),
mailed_amount_cents bigint check(mailed_amount_cents>=0),
mailed_at timestamptz,
updated_at timestamptz not null default now(),
created_at timestamptz not null default now(),
check(status<>'mailed' or (mailed_at is not null and mailed_amount_cents is not null))
);
create index sos_direct_check_payout_status_idx on public.sos_direct_check_payouts(status,mode,created_at);
alter table public.sos_direct_check_payouts enable row level security;
revoke all on public.sos_direct_check_payouts from public,anon,authenticated;
grant select,insert,update on public.sos_direct_check_payouts to service_role;
create policy service_role_direct_check_payouts on public.sos_direct_check_payouts for all to service_role using(true) with check(true);
create function public.sos_direct_refresh_check_payout_v1(p_booking_id uuid) returns void language plpgsql security invoker set search_path='' as $$
declare p public.sos_direct_payments;b public.sos_direct_bookings;due bigint;net bigint;state text;
begin
select * into p from public.sos_direct_payments where booking_id=p_booking_id;
if not found or p.settlement_type<>'mailed_check' or p.paid_at is null then return;end if;
select * into b from public.sos_direct_bookings where id=p_booking_id;
net:=p.amount_cents-p.refund_cents;
due:=net-(net*p.commission_bps+5000)/10000;
state:=case when p.dispute_open then 'held_dispute' when due=0 then 'refunded' when b.status='completed' then 'ready_for_review' else 'awaiting_completion' end;
insert into public.sos_direct_check_payouts(booking_id,hero_id,mode,amount_cents,status) values(p.booking_id,p.hero_id,p.mode,due,state)
on conflict(booking_id) do update set amount_cents=excluded.amount_cents,status=case when public.sos_direct_check_payouts.mailed_at is not null then case when public.sos_direct_check_payouts.mailed_amount_cents=excluded.amount_cents and excluded.status='ready_for_review' then 'mailed' else 'review_required' end else excluded.status end,updated_at=now();
end $$;
create function public.sos_direct_check_payout_trigger_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
if TG_TABLE_NAME='sos_direct_payments' then perform public.sos_direct_refresh_check_payout_v1(new.booking_id);else perform public.sos_direct_refresh_check_payout_v1(new.id);end if;
return new;
end $$;
create trigger sos_direct_check_payment_refresh after insert or update on public.sos_direct_payments for each row execute function public.sos_direct_check_payout_trigger_v1();
create trigger sos_direct_check_booking_refresh after update of status on public.sos_direct_bookings for each row execute function public.sos_direct_check_payout_trigger_v1();
revoke all on function public.sos_direct_refresh_check_payout_v1(uuid),public.sos_direct_check_payout_trigger_v1() from public,anon,authenticated;
grant execute on function public.sos_direct_refresh_check_payout_v1(uuid),public.sos_direct_check_payout_trigger_v1() to service_role;
create view public.v_sos_direct_payout_command_v1 with(security_invoker=true) as
select (select count(*) from public.sos_hero_payout_profiles p join public.sos_heroes h on h.id=p.hero_id where h.verification_status='verified' and not coalesce(h.is_demo,false) and p.payout_preference='mailed_check' and p.tax_form_status='received' and nullif(trim(p.mail_name),'') is not null and nullif(trim(p.mail_line1),'') is not null and nullif(trim(p.mail_city),'') is not null and nullif(trim(p.mail_state),'') is not null and nullif(trim(p.mail_zip),'') is not null) ready_check_profiles,
count(*) filter(where mode='live' and status='ready_for_review') checks_awaiting_review,
coalesce(sum(amount_cents) filter(where mode='live' and status='ready_for_review'),0) check_cents_awaiting_review,
coalesce(sum(amount_cents) filter(where mode='live' and status='awaiting_completion'),0) check_cents_awaiting_completion,
count(*) filter(where mode='live' and status in ('held_dispute','review_required')) check_exceptions
from public.sos_direct_check_payouts;
revoke all on public.v_sos_direct_payout_command_v1 from public,anon,authenticated;
grant select on public.v_sos_direct_payout_command_v1 to service_role;
