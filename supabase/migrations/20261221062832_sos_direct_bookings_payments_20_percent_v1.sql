create table public.sos_direct_config (
 singleton boolean primary key default true check(singleton),
 commission_bps int not null default 2000 check(commission_bps=2000),
 guest_booking_enabled boolean not null default false,
 checkout_enabled boolean not null default false,
 updated_at timestamptz not null default now()
);
insert into public.sos_direct_config(singleton) values(true);
create table public.sos_direct_profiles (
 hero_id uuid primary key references public.sos_heroes(id) on delete restrict,
 slug text unique not null check(slug ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
 display_name text not null check(length(display_name) between 2 and 100),
 published boolean not null default false,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.sos_direct_bookings (
 id uuid primary key default gen_random_uuid(),
 hero_id uuid not null references public.sos_heroes(id) on delete restrict,
 source text not null check(source in ('phone','in_person','provider_link','qr','repeat_customer','other')),
 service text not null check(length(service) between 2 and 150),
 customer_name text check(length(customer_name)<=150),
 customer_contact text check(length(customer_contact)<=254),
 service_address text check(length(service_address)<=500),
 scheduled_at timestamptz,
 status text not null default 'requested' check(status in ('requested','quoted','confirmed','in_progress','completed','cancelled')),
 amount_cents bigint check(amount_cents between 100 and 1000000),
 commission_bps int not null default 2000 check(commission_bps=2000),
 platform_fee_cents bigint generated always as ((amount_cents*commission_bps+5000)/10000) stored,
 hero_share_cents bigint generated always as (amount_cents-(amount_cents*commission_bps+5000)/10000) stored,
 currency text not null default 'usd' check(currency='usd'),
 request_key uuid not null default gen_random_uuid(),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(hero_id,request_key),
 unique(id,hero_id)
);
create index sos_direct_bookings_hero_created_idx on public.sos_direct_bookings(hero_id,created_at desc);
create table public.sos_direct_payments (
 booking_id uuid primary key,
 hero_id uuid not null,
 foreign key(booking_id,hero_id) references public.sos_direct_bookings(id,hero_id),
 amount_cents bigint not null check(amount_cents between 100 and 1000000),
 commission_bps int not null default 2000 check(commission_bps=2000),
 platform_fee_cents bigint generated always as ((amount_cents*commission_bps+5000)/10000) stored,
 hero_share_cents bigint generated always as (amount_cents-(amount_cents*commission_bps+5000)/10000) stored,
 currency text not null default 'usd' check(currency='usd'),
 mode text not null check(mode in ('test','live')),
 status text not null default 'pending' check(status in ('pending','open','paid','failed','expired','partially_refunded','refunded','disputed')),
 stripe_checkout_session_id text unique,
 stripe_payment_intent_id text unique,
 stripe_charge_id text unique,
 stripe_connect_id text not null,
 stripe_transfer_id text unique,
 refund_cents bigint not null default 0 check(refund_cents>=0 and refund_cents<=amount_cents),
 dispute_open boolean not null default false,
 paid_at timestamptz,
 reconciled_at timestamptz,
 checkout_expires_at timestamptz,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.sos_direct_events (
 id bigint generated always as identity primary key,
 booking_id uuid not null references public.sos_direct_bookings(id),
 event_type text not null,
 event_key text not null unique,
 actor_type text not null check(actor_type in ('hero','guest','stripe','system')),
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index sos_direct_events_booking_idx on public.sos_direct_events(booking_id,created_at);
alter table public.sos_direct_config enable row level security;
alter table public.sos_direct_profiles enable row level security;
alter table public.sos_direct_bookings enable row level security;
alter table public.sos_direct_payments enable row level security;
alter table public.sos_direct_events enable row level security;
revoke all on public.sos_direct_config,public.sos_direct_profiles,public.sos_direct_bookings,public.sos_direct_payments,public.sos_direct_events from public,anon,authenticated;
grant select,insert,update on public.sos_direct_config,public.sos_direct_profiles,public.sos_direct_bookings,public.sos_direct_payments,public.sos_direct_events to service_role;
grant usage,select on sequence public.sos_direct_events_id_seq to service_role;
create view public.v_sos_direct_daily_v1 with(security_invoker=true) as
with b as (
select (created_at at time zone 'America/New_York')::date as report_date,source,count(*) bookings_created,count(*) filter(where status='requested') requested,count(*) filter(where status='quoted') quoted,count(*) filter(where status='confirmed') confirmed,count(*) filter(where status='completed') completed,count(*) filter(where status='cancelled') cancelled,coalesce(sum(amount_cents),0) quoted_cents
from public.sos_direct_bookings group by 1,2
), p as (
select (p.paid_at at time zone 'America/New_York')::date as report_date,b.source,count(*) paid_transactions,sum(p.amount_cents) gross_paid_cents,sum(p.platform_fee_cents) gross_platform_fee_cents,sum(p.hero_share_cents) gross_hero_share_cents,sum(p.refund_cents) refund_cents,count(*) filter(where p.dispute_open) disputes
from public.sos_direct_payments p join public.sos_direct_bookings b on b.id=p.booking_id where p.mode='live' and p.paid_at is not null group by 1,2
)
select coalesce(b.report_date,p.report_date) report_date,coalesce(b.source,p.source) source,coalesce(bookings_created,0) bookings_created,coalesce(requested,0) requested,coalesce(quoted,0) quoted,coalesce(confirmed,0) confirmed,coalesce(completed,0) completed,coalesce(cancelled,0) cancelled,coalesce(quoted_cents,0) quoted_cents,coalesce(paid_transactions,0) paid_transactions,coalesce(gross_paid_cents,0) gross_paid_cents,coalesce(gross_platform_fee_cents,0) gross_platform_fee_cents,coalesce(gross_hero_share_cents,0) gross_hero_share_cents,coalesce(refund_cents,0) refund_cents,coalesce(disputes,0) disputes from b full join p using(report_date,source);
revoke all on public.v_sos_direct_daily_v1 from public,anon,authenticated;
grant select on public.v_sos_direct_daily_v1 to service_role;
create view public.v_sos_direct_command_v1 with(security_invoker=true) as
select now() as source_at,2000 as commission_bps,c.guest_booking_enabled,c.checkout_enabled,
(select count(*) from public.sos_heroes where verification_status='verified' and not coalesce(is_demo,false)) verified_real_heroes,
(select count(*) from public.sos_heroes where verification_status='verified' and not coalesce(is_demo,false) and stripe_connect_id is not null) connected_heroes,
(select count(*) from public.sos_direct_profiles where published) published_profiles,
(select count(*) from public.sos_direct_bookings) bookings,
(select count(*) from public.sos_direct_bookings where status in ('requested','quoted')) outstanding_bookings,
(select count(*) from public.sos_direct_payments where mode='live' and paid_at is not null) paid_transactions,
(select coalesce(sum(amount_cents),0) from public.sos_direct_payments where mode='live' and paid_at is not null) gross_paid_cents,
(select coalesce(sum(platform_fee_cents),0) from public.sos_direct_payments where mode='live' and paid_at is not null) gross_platform_fee_cents,
(select coalesce(sum(hero_share_cents),0) from public.sos_direct_payments where mode='live' and paid_at is not null) gross_hero_share_cents,
(select coalesce(sum(refund_cents),0) from public.sos_direct_payments where mode='live' and paid_at is not null) refund_cents,
(select count(*) from public.sos_direct_payments where mode='live' and dispute_open) disputes
from public.sos_direct_config c;
revoke all on public.v_sos_direct_command_v1 from public,anon,authenticated;
grant select on public.v_sos_direct_command_v1 to service_role;
