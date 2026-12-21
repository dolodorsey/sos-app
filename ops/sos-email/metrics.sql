-- Operator-only; no recipient email addresses returned.
select state,count(*) as messages,count(provider_email_id) as provider_ids,max(updated_at) as last_update
from public.sos_email_outbox_v1 group by state order by state;
select intent,source,campaign,placement,count(*) as captured_requests,
 count(*) filter(where marketing_opt_in) as marketing_opt_in_pending_confirmation
from public.sos_email_intake_v1 group by intent,source,campaign,placement order by captured_requests desc;
select intent,source,campaign,placement,count(*) filter(where o.state='accepted') as accepted,
 count(*) filter(where o.state='delivered') as delivered
from public.sos_email_intake_v1 i left join public.sos_email_outbox_v1 o on o.entity_ref=i.id and o.event_source='conversion_intake'
group by intent,source,campaign,placement;
select utc_day,reserved from public.sos_email_attempt_budget_v1 order by utc_day desc limit 14;
