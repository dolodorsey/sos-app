-- Only run against the disposable fixture DB. No external email or real records.
begin;
do $$
declare lead text; picked record; result boolean;
begin
  if not exists(select 1 from public.sos_email_runtime_v1 where singleton and not intake_enabled and not app_events_enabled and not send_enabled) then raise exception 'Switches not default off';end if;
  if has_table_privilege('anon','public.sos_email_outbox_v1','select') or has_table_privilege('authenticated','public.sos_email_intake_v1','insert') or has_function_privilege('anon','public.sos_email_capture_v1(text,text,text,text,text,boolean,text)','execute') then raise exception 'Client grant leak';end if;
  if not has_function_privilege('service_role','public.sos_email_capture_v1(text,text,text,text,text,boolean,text)','execute') then raise exception 'Service role access absent';end if;
  select public.sos_email_capture_v1('qa1@example.invalid','download','instagram','qa','test',false,repeat('a',64)) into lead;
  if lead<>'disabled' or exists(select 1 from public.sos_email_intake_v1) then raise exception 'Disabled intake wrote rows';end if;
  update public.sos_email_runtime_v1 set intake_enabled=true,daily_cap=1;
  if public.sos_email_capture_v1('qa1@example.invalid','download','instagram','qa','test',false,repeat('a',64))<>'recorded' then raise exception 'Capture failed';end if;
  if public.sos_email_capture_v1('QA1@example.invalid','download','qr','qa','test2',true,repeat('b',64))<>'duplicate' then raise exception 'Duplicate allowed';end if;
  if not exists(select 1 from public.sos_email_intake_v1 where source='instagram' and placement='test' and consent_state='request_only') then raise exception 'Intake attribution missing';end if;
  if public.sos_email_capture_v1('qa1@example.invalid','civilian','qr','qa','test2',true,repeat('b',64))<>'recorded' then raise exception 'Second intent failed';end if;
  if not exists(select 1 from public.sos_email_intake_v1 where consent_state='marketing_opt_in_pending_confirmation') then raise exception 'Consent state missing';end if;
  if public.sos_email_capture_v1('qa1@example.invalid','partner','qr','qa','test2',true,repeat('b',64))<>'rate_limited' then raise exception 'Recipient cap failed';end if;
  if exists(select 1 from public.sos_email_claim_v1(10)) then raise exception 'Disabled worker claimed';end if;
  update public.sos_email_runtime_v1 set send_enabled=true;
  select * into picked from public.sos_email_claim_v1(10);
  if picked.id is null then raise exception 'Worker did not claim';end if;
  if exists(select 1 from public.sos_email_claim_v1(10)) then raise exception 'Daily budget exceeded';end if;
  if not public.sos_email_job_allowed_v1(picked.id,picked.lease_id) then raise exception 'Current lease not allowed';end if;
  select public.sos_email_event_v1('qa-event-01','qa-provider-123','email.delivered') into result;
  if result is not false then raise exception 'Early receipt was incorrectly acknowledged';end if;
  perform public.sos_email_finish_v1(picked.id,picked.lease_id,'accepted','qa-provider-123',null);
  if not exists(select 1 from public.sos_email_outbox_v1 where id=picked.id and state='accepted' and delivered_at is null) then raise exception 'Provider acceptance incorrectly recorded as delivery';end if;
  if not public.sos_email_event_v1('qa-event-01','qa-provider-123','email.delivered') then raise exception 'Receipt retry failed';end if;
  if not public.sos_email_event_v1('qa-event-01','qa-provider-123','email.delivered') then raise exception 'Receipt idempotency failed';end if;
  if (select count(*) from public.sos_email_delivery_event_v1 where event_id='qa-event-01')<>1 then raise exception 'Duplicate receipt';end if;
  perform public.sos_email_event_v1('qa-event-02','qa-provider-123','email.complained');
  perform public.sos_email_event_v1('qa-event-03','qa-provider-123','email.delivered');
  if not exists(select 1 from public.sos_email_outbox_v1 where id=picked.id and state='complained') then raise exception 'Complaint overwritten';end if;
  if not exists(select 1 from public.sos_email_suppression_v1 where email=picked.email and reason='email.complained') then raise exception 'Complaint not suppressed';end if;
  update public.sos_email_runtime_v1 set send_enabled=false,intake_enabled=false;
end $$;
do $$
declare a uuid:=gen_random_uuid();u uuid:=gen_random_uuid();h_auth uuid:=gen_random_uuid();h_user uuid:=gen_random_uuid();h uuid:=gen_random_uuid();app uuid:=gen_random_uuid();mission uuid:=gen_random_uuid();pay uuid:=gen_random_uuid();pay_delayed uuid:=gen_random_uuid();member uuid:=gen_random_uuid();support uuid:=gen_random_uuid(); got text;
begin
 update public.sos_email_runtime_v1 set app_events_enabled=true;
 insert into auth.users values(a,'civilian@example.invalid',null),(h_auth,'hero@example.invalid',now());
 insert into public.sos_users values(u,a,'civilian@example.invalid',false,null,'citizen','active'),(h_user,h_auth,'hero@example.invalid',false,null,'hero','active');
 if exists(select 1 from public.sos_email_outbox_v1 where email='civilian@example.invalid') then raise exception 'Unverified account received email';end if;
 update auth.users set email_confirmed_at=now() where id=a;
 insert into public.sos_heroes values(h,h_user,false);
 insert into public.sos_hero_applications values(app,'hero@example.invalid',h_auth,h_user,'documents_required');
 update public.sos_hero_applications set status='approved' where id=app;
 insert into public.sos_missions values(mission,u,null,'requested');
 update public.sos_missions set status='assigned',hero_id=h where id=mission;
 update public.sos_missions set status='completed' where id=mission;
 insert into public.sos_payments values(pay,u,h,null,'authorized',null,null,'authorized_hold',null);
 update public.sos_payments set payment_status='captured',captured_at=now() where id=pay;
 update public.sos_payments set payment_status='refunded',refunded_at=now(),refund_amount=25 where id=pay;
 update public.sos_payments set escrow_status='released_to_hero',released_at=now() where id=pay;
 -- A provider may set status and its confirmation timestamp in separate updates.
 insert into public.sos_payments values(pay_delayed,u,h,null,'authorized',null,null,'authorized_hold',null);
 update public.sos_payments set payment_status='refunded',refund_amount=25 where id=pay_delayed;
 if exists(select 1 from public.sos_email_outbox_v1 where entity_ref=pay_delayed and template_key='refund_update') then raise exception 'Refund sent before confirmation timestamp';end if;
 update public.sos_payments set refunded_at=now() where id=pay_delayed;
 if (select count(*) from public.sos_email_outbox_v1 where entity_ref=pay_delayed and template_key='refund_update')<>1 then raise exception 'Delayed refund confirmation missed';end if;
 update public.sos_payments set refunded_at=now()+interval '1 second' where id=pay_delayed;
 if (select count(*) from public.sos_email_outbox_v1 where entity_ref=pay_delayed and template_key='refund_update')<>1 then raise exception 'Refund timestamp correction duplicated email';end if;
 update public.sos_payments set escrow_status='released_to_hero' where id=pay_delayed;
 if exists(select 1 from public.sos_email_outbox_v1 where entity_ref=pay_delayed and template_key='payout_update') then raise exception 'Payout sent before confirmation timestamp';end if;
 update public.sos_payments set released_at=now() where id=pay_delayed;
 if (select count(*) from public.sos_email_outbox_v1 where entity_ref=pay_delayed and template_key='payout_update')<>1 then raise exception 'Delayed payout confirmation missed';end if;
 update public.sos_payments set released_at=now()+interval '1 second' where id=pay_delayed;
 if (select count(*) from public.sos_email_outbox_v1 where entity_ref=pay_delayed and template_key='payout_update')<>1 then raise exception 'Payout timestamp correction duplicated email';end if;
 insert into public.sos_subscriptions values(member,u,'active','shield');
 insert into public.sos_support_tickets values(support,u,null);
 update public.sos_support_tickets set resolved_at=now() where id=support;
 foreach got in array array['civilian_welcome','hero_welcome','application_received','application_documents','application_approved','mission_requested','mission_assigned','mission_complete','hero_mission_complete','payment_captured','refund_update','payout_update','membership_update','support_received','support_resolved'] loop
  if not exists(select 1 from public.sos_email_outbox_v1 where template_key=got) then raise exception 'Missing app trigger template: %',got;end if;
 end loop;
 if exists(select 1 from public.sos_email_outbox_v1 where template_key in ('mission_requested','mission_assigned') and expires_at>now()+interval '31 minutes') then raise exception 'Stale mission message TTL invalid';end if;
 if exists(select 1 from public.sos_email_outbox_v1 where template_key like '%reminder%' or template_key like '%reactivation%') then raise exception 'Marketing unexpectedly enqueued';end if;
 update public.sos_email_runtime_v1 set app_events_enabled=false;
end $$;
rollback;
