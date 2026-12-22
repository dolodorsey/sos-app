create view public.v_sos_direct_activity_v1 with(security_invoker=true) as
select b.id booking_id,b.hero_id,coalesce(pf.display_name,'Superhero '||left(b.hero_id::text,8)) provider,b.source,b.service,b.status booking_status,b.scheduled_at,b.created_at,b.updated_at,b.amount_cents,b.platform_fee_cents,b.hero_share_cents,case when p.mode='live' then p.status else null end payment_status,case when p.mode='live' then p.paid_at else null end paid_at,case when p.mode='live' then p.refund_cents else null end refund_cents,case when p.mode='live' then p.dispute_open else null end dispute_open
from public.sos_direct_bookings b left join public.sos_direct_profiles pf on pf.hero_id=b.hero_id left join public.sos_direct_payments p on p.booking_id=b.id;
revoke all on public.v_sos_direct_activity_v1 from public,anon,authenticated;
grant select on public.v_sos_direct_activity_v1 to service_role;
