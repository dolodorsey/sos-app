-- Hero onboarding, end to end: apply -> documents -> agreements -> review ->
-- conditional approval -> go-live checklist -> verified -> on duty.
-- Fixes the dead ends that kept every real applicant from going live:
--   1. One current file per document type: a new upload replaces the older one.
--   2. Conditional approval asked for a government ID the application never
--      collects. The driver license IS the government ID; the selfie the
--      application requires is now part of the gate too.
--   3. Nothing ever moved an application to 'approved', so the go-live
--      checklist was never created. It is now created at conditional approval,
--      pre-filled with the documents operations already accepted (no second
--      upload of the same file), and the application flips to 'approved'
--      automatically once every required check has passed.
--   4. Passing the equipment, vehicle or skills check last never recalculated
--      the Hero's status. Every check review now recalculates.
-- Background check, test mission and payout stay manual operator/Stripe gates.

-- 1. One current file per document type -------------------------------------
create or replace function private.sos_hero_keep_latest_document()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $$
begin
  delete from public.sos_hero_application_documents d
   where d.application_id = new.application_id
     and d.document_type = new.document_type
     and d.id <> new.id;
  return new;
end $$;

revoke all on function private.sos_hero_keep_latest_document() from public, anon, authenticated;

drop trigger if exists sos_hero_keep_latest_document on public.sos_hero_application_documents;
create trigger sos_hero_keep_latest_document
  after insert on public.sos_hero_application_documents
  for each row execute function private.sos_hero_keep_latest_document();

delete from public.sos_hero_application_documents d
 using public.sos_hero_application_documents newer
 where newer.application_id = d.application_id
   and newer.document_type = d.document_type
   and (newer.created_at, newer.id) > (d.created_at, d.id);

-- 3a. Go-live checklist seeded from the application ---------------------------
create or replace function private.sos_hero_seed_verification_from_application(p_application_id uuid, p_hero_id uuid)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $$
declare
  m record; paths text[]; all_accepted boolean;
begin
  if p_application_id is null or p_hero_id is null then return; end if;
  perform private.sos_initialize_hero_verification(p_hero_id);

  for m in
    select * from (values
      ('identity',       array['drivers_license','government_id','selfie','other'], true),
      ('license',        array['drivers_license'],                                  true),
      ('insurance',      array['insurance','commercial_insurance'],                 true),
      ('equipment',      array['equipment_photo'],                                  false),
      ('vehicle',        array['vehicle_photo','vehicle_registration'],             false),
      ('service_skills', array['certification','business_license'],                 false)
    ) as t(check_type, doc_types, pass_when_accepted)
  loop
    select coalesce(array_agg(d.storage_path order by d.created_at), '{}'),
           coalesce(bool_and(d.status = 'accepted'), false)
      into paths, all_accepted
      from public.sos_hero_application_documents d
     where d.application_id = p_application_id
       and d.document_type = any(m.doc_types)
       and d.status <> 'rejected';
    if cardinality(paths) = 0 then continue; end if;

    update public.sos_hero_verification_checks v
       set evidence_urls = (select coalesce(array_agg(distinct x), '{}') from unnest(coalesce(v.evidence_urls, '{}') || paths) x),
           status = case
                      when v.status in ('passed','failed','waived') then v.status
                      when m.pass_when_accepted and all_accepted then 'passed'
                      else 'submitted'
                    end,
           notes = case
                     when v.status in ('passed','failed','waived') then v.notes
                     when m.pass_when_accepted and all_accepted then 'Accepted by operations during application review.'
                     else 'From the Hero application. Operations reviews before passing.'
                   end,
           reviewed_by = case when v.status not in ('passed','failed','waived') and m.pass_when_accepted and all_accepted
                              then 'application review' else v.reviewed_by end,
           reviewed_at = case when v.status not in ('passed','failed','waived') and m.pass_when_accepted and all_accepted
                              then now() else v.reviewed_at end,
           updated_at = now()
     where v.hero_id = p_hero_id and v.check_type = m.check_type;
  end loop;

  perform private.sos_recompute_hero_verification(p_hero_id);
end $$;

revoke all on function private.sos_hero_seed_verification_from_application(uuid, uuid) from public, anon, authenticated;

-- 2 + 3b. Conditional approval: correct gate, seed the checklist ----------------
do $$
declare def text; patched text;
begin
  select pg_get_functiondef('public.sos_ops_review_hero_application(uuid,text,text)'::regprocedure) into def;

  if position('sos_hero_seed_verification_from_application' in def) = 0 then
    patched := regexp_replace(def,
      'select count\(distinct document_type\) into accepted_required\s+from public\.sos_hero_application_documents\s+where application_id=a\.id\s+and status=''accepted''\s+and document_type in \(''government_id'',''drivers_license'',''insurance''\);\s+if accepted_required<3 then\s+raise exception ''Accept government ID, driver license, and insurance before conditional approval'';\s+end if;',
      'select (case when bool_or(document_type in (''drivers_license'',''government_id'')) then 1 else 0 end)
          + (case when bool_or(document_type=''insurance'') then 1 else 0 end)
          + (case when bool_or(document_type in (''selfie'',''other'')) then 1 else 0 end)
      into accepted_required
    from public.sos_hero_application_documents
    where application_id=a.id
      and status=''accepted'';
    if coalesce(accepted_required,0)<3 then
      raise exception ''Accept the driver license, selfie, and insurance before conditional approval'';
    end if;');
    if patched = def then raise exception 'conditional approval gate not found'; end if;

    def := patched;
    patched := regexp_replace(def,
      '(update public\.sos_hero_applications\s+set source_user_id=u\.id,source_hero_id=h\.id,candidate_id=c\.id\s+where id=a\.id;)',
      '\1
    perform private.sos_hero_seed_verification_from_application(a.id, h.id);');
    if patched = def then raise exception 'conditional approval link step not found'; end if;

    execute patched;
  end if;
end $$;

-- 3c + 4. Recalculate after every check; approve the application when verified --
create or replace function private.sos_recompute_hero_verification(p_hero_id uuid)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $$
declare v_identity text; v_background text; v_license text; v_insurance text; v_test text; v_overall text;
begin
 select max(status) filter(where check_type='identity'),max(status) filter(where check_type='background'),max(status) filter(where check_type='license'),max(status) filter(where check_type='insurance'),max(status) filter(where check_type='test_mission')
 into v_identity,v_background,v_license,v_insurance,v_test from public.sos_hero_verification_checks where hero_id=p_hero_id;
 if exists(select 1 from public.sos_hero_verification_checks where hero_id=p_hero_id and required and status='failed') then v_overall:='rejected';
 elsif not exists(select 1 from public.sos_hero_verification_checks where hero_id=p_hero_id)
    or exists(select 1 from public.sos_hero_verification_checks where hero_id=p_hero_id and required and status<>'passed') then
   if exists(select 1 from public.sos_hero_verification_checks where hero_id=p_hero_id and required and status='under_review') then v_overall:='under_review';
   elsif exists(select 1 from public.sos_hero_verification_checks where hero_id=p_hero_id and required and status='submitted') then v_overall:='documents_submitted';
   else v_overall:='pending'; end if;
 else v_overall:='verified'; end if;
 update public.sos_heroes set id_verified=coalesce(v_identity='passed',false),background_cleared=coalesce(v_background='passed',false),license_verified=coalesce(v_license='passed',false),insurance_verified=coalesce(v_insurance='passed',false),test_mission_passed=coalesce(v_test='passed',false),verification_status=v_overall,updated_at=now() where id=p_hero_id;
 if v_overall='verified' then
   update public.sos_hero_applications set status='approved', updated_at=now()
    where source_hero_id=p_hero_id and status='conditionally_approved';
 end if;
end;
$$;

do $$
declare def text; patched text;
begin
  select pg_get_functiondef(p.oid) into def from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname='sos_ops_review_verification_check';
  if def is null then raise exception 'sos_ops_review_verification_check not found'; end if;
  patched := regexp_replace(def,
    'if p_check_type in \(''identity'',''background'',''license'',''insurance'',''test_mission''\) then perform private\.sos_recompute_hero_verification\(p_hero_id\); end if;',
    'perform private.sos_recompute_hero_verification(p_hero_id);');
  if patched = def and position('perform private.sos_recompute_hero_verification(p_hero_id);' in def) = 0 then
    raise exception 'verification recompute step not found';
  end if;
  if patched <> def then execute patched; end if;
end $$;
