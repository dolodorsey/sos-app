-- Disposable PostgreSQL fixture. Matches the required live S.O.S. column types and state checks.
-- No customer records, production credentials, network calls, or production connections.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create table public.sos_users(id uuid primary key,auth_id uuid,email text,is_demo boolean,deleted_at timestamptz,role text,status text);
create table public.sos_heroes(id uuid primary key,user_id uuid,is_demo boolean);
create table public.sos_hero_applications(id uuid primary key,email text,source_auth_id uuid,source_user_id uuid,status text);
create table public.sos_missions(id uuid primary key,citizen_id uuid,hero_id uuid,status text);
create table public.sos_payments(id uuid primary key,citizen_id uuid,hero_id uuid,captured_at timestamptz,payment_status text,refunded_at timestamptz,refund_amount numeric,escrow_status text,released_at timestamptz);
create table public.sos_subscriptions(id uuid primary key,user_id uuid,status text,plan text);
create table public.sos_support_tickets(id uuid primary key,user_id uuid,resolved_at timestamptz);
