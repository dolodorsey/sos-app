-- REVIEWED DEPLOYMENT ONLY. Never run until the worker token exists in both Edge
-- Function secrets and Supabase Vault, and the worker's staging tests pass.
-- The scheduler does no HTTP work while the sending switch is off.
-- Existing pg_cron/pg_net/supabase_vault extensions were read back on 2026-12-16.
select cron.schedule('sos-email-worker-v1','*/2 * * * *',$job$
  select net.http_post(
    url:='https://cxdqkjvtpilvouwtbgdy.supabase.co/functions/v1/sos-email-worker',
    headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||s.decrypted_secret),
    body:='{}'::jsonb,
    timeout_milliseconds:=120000
  )
  from vault.decrypted_secrets s
  where s.name='sos_email_worker_token'
    and exists(select 1 from public.sos_email_runtime_v1 where singleton and send_enabled);
$job$);
-- Kill switch (run only if needed): UPDATE public.sos_email_runtime_v1 SET send_enabled=false WHERE singleton;
-- Do not drop the receipt tables or delete existing data.
