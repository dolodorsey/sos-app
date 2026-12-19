create function private.sos_signup_daily_aggregate_v2()
returns table(report_date date,campaign_key text,account_handle text,confirmed_auth_registrations_with_source bigint,confirmed_active_profile_accounts_with_source bigint,submitted_provider_applications_with_source bigint,evidence_class text)
language sql stable security definer set search_path=pg_catalog,private,public as $$
select (u.created_at at time zone 'America/New_York')::date,c.campaign_key,c.account_handle,
count(distinct u.id) filter(where u.email_confirmed_at is not null),
count(distinct p.id) filter(where p.status='active' and p.is_demo is not true and p.deleted_at is null and u.email_confirmed_at is not null),
count(distinct a.id) filter(where u.email_confirmed_at is not null),
'Actual authenticated account and application records with signup-session declared campaign; not independently verified platform click'::text
from private.sos_social_signup_attribution_v2 r join private.sos_social_campaign_codes_v2 c on c.code=r.code join auth.users u on u.id=r.auth_user_id left join public.sos_users p on p.auth_id=u.id left join public.sos_hero_applications a on a.source_auth_id=u.id group by 1,2,3;
$$;
revoke all on function private.sos_signup_daily_aggregate_v2() from public,anon,authenticated;
grant execute on function private.sos_signup_daily_aggregate_v2() to service_role;
create or replace view public.v_sos_social_signup_daily_v2 with (security_invoker=true) as
select * from private.sos_signup_daily_aggregate_v2();
revoke all on public.v_sos_social_signup_daily_v2 from public,anon,authenticated;
grant select on public.v_sos_social_signup_daily_v2 to service_role;