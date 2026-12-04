-- S.O.S. Hero requirements by service + signed agreements (Dec 3, 2026, Dolo:
-- "make sure they are fully equipped, fully functional, we're protected, and they upload everything needed").
--
-- 1. New document type 'commercial_insurance' (tow truck commercial auto + on-hook certificate).
-- 2. sos_hero_application_agreements: one row per signed agreement, with the version and a
--    SHA-256 of the exact text shown, the typed name, and the browser it was signed from.
-- 3. public.sos_hero_application_missing(): the single list of what an application still needs.
--    Mirrors src/lib/sosHeroRequirements.js. Applications move to 'waitlisted' (ready for review)
--    only when nothing is missing.
-- 4. Upload RPC accepts the new type and uses the same check.
-- Additive: no existing row changes. Applications already past 'waitlisted' are not touched.

alter table public.sos_hero_application_documents
  drop constraint if exists sos_hero_application_documents_document_type_check;
alter table public.sos_hero_application_documents
  add constraint sos_hero_application_documents_document_type_check
  check (document_type = any (array['government_id','drivers_license','selfie','insurance','commercial_insurance','vehicle_registration','business_license','certification','vehicle_photo','equipment_photo','other']::text[]));

create table if not exists public.sos_hero_application_agreements (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.sos_hero_applications(id) on delete cascade,
  auth_id uuid not null,
  agreement_key text not null check (agreement_key in ('esign_consent','contractor_agreement','background_disclosure','background_authorization','safety_rules')),
  version text not null,
  text_sha256 text not null check (text_sha256 ~ '^[0-9a-f]{64}$'),
  signed_name text not null check (length(btrim(signed_name)) between 3 and 120),
  user_agent text,
  signed_at timestamptz not null default now(),
  unique (application_id, agreement_key, version)
);
alter table public.sos_hero_application_agreements enable row level security;
revoke all on public.sos_hero_application_agreements from anon, authenticated;
create index if not exists sos_hero_application_agreements_app_idx on public.sos_hero_application_agreements(application_id);

-- Current agreement version. Bump together with AGREEMENT_VERSION in src/lib/sosHeroRequirements.js.
create or replace function public.sos_hero_agreement_version()
returns text language sql immutable as $$ select '2026-12-03'::text $$;

-- What an application still needs: document keys and agreement keys.
create or replace function public.sos_hero_application_missing(p_application_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public'
as $$
declare
  a public.sos_hero_applications%rowtype;
  svc text[];
  docs text[];
  missing text[] := '{}';
  k text;
begin
  select * into a from public.sos_hero_applications where id = p_application_id;
  if not found then return '[]'::jsonb; end if;
  svc := coalesce(a.launch_services, '{}');
  select coalesce(array_agg(distinct document_type), '{}') into docs
    from public.sos_hero_application_documents where application_id = a.id and status <> 'rejected';

  if not docs && array['drivers_license'] then missing := array_append(missing, 'drivers_license'); end if;
  if not docs && array['selfie','other'] then missing := array_append(missing, 'selfie'); end if;
  if not docs && array['insurance'] then missing := array_append(missing, 'insurance'); end if;
  if 'tow' = any(svc) then
    if not docs && array['commercial_insurance'] then missing := array_append(missing, 'commercial_insurance'); end if;
    if not docs && array['vehicle_registration'] then missing := array_append(missing, 'vehicle_registration'); end if;
  end if;
  if svc && array['tow','lockout'] and not docs && array['business_license','certification'] then
    missing := array_append(missing, 'trade_proof');
  end if;
  if svc && array['fuel','jump','flat','lockout'] and not docs && array['equipment_photo'] then
    missing := array_append(missing, 'equipment_photo');
  end if;

  foreach k in array array['esign_consent','contractor_agreement','background_disclosure','background_authorization','safety_rules'] loop
    if not exists (select 1 from public.sos_hero_application_agreements g
                   where g.application_id = a.id and g.agreement_key = k and g.version = public.sos_hero_agreement_version()) then
      missing := array_append(missing, k);
    end if;
  end loop;
  return to_jsonb(missing);
end $$;
revoke all on function public.sos_hero_application_missing(uuid) from public, anon, authenticated;

-- Move between 'documents_required' and 'waitlisted' from the single requirement list.
create or replace function public.sos_hero_application_refresh_status(p_application_id uuid)
returns text language plpgsql security definer set search_path to 'pg_catalog','public'
as $$
declare complete boolean; s text;
begin
  complete := jsonb_array_length(public.sos_hero_application_missing(p_application_id)) = 0;
  update public.sos_hero_applications
     set status = case when status in ('documents_required','waitlisted') then case when complete then 'waitlisted' else 'documents_required' end else status end,
         credentials_complete_at = case when status in ('documents_required','waitlisted') then case when complete then coalesce(credentials_complete_at, now()) else null end else credentials_complete_at end,
         updated_at = now()
   where id = p_application_id
   returning status into s;
  return s;
end $$;
revoke all on function public.sos_hero_application_refresh_status(uuid) from public, anon, authenticated;

create or replace function public.sos_hero_submit_application_document(p_application_id uuid, p_document_type text, p_path text)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','public','private','storage'
as $$
declare a public.sos_hero_applications%rowtype; final_status text; missing jsonb; total int;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into a from public.sos_hero_applications where id=p_application_id and source_auth_id=auth.uid() for update;
  if not found then raise exception 'Bound Hero application required' using errcode='42501'; end if;
  if p_document_type not in ('government_id','drivers_license','selfie','insurance','commercial_insurance','vehicle_registration','business_license','certification','vehicle_photo','equipment_photo','other') then raise exception 'Unsupported document type'; end if;
  if p_path is null or p_path not like 'applications/'||auth.uid()::text||'/'||a.id::text||'/'||p_document_type||'/%' or position('..' in p_path)>0 then raise exception 'Invalid application document path'; end if;
  if not exists(select 1 from storage.objects where bucket_id='marketplace-verification' and name=p_path) then raise exception 'Uploaded credential file not found'; end if;
  insert into public.sos_hero_application_documents(application_id,auth_id,document_type,storage_path) values(a.id,auth.uid(),p_document_type,p_path) on conflict(storage_path) do nothing;
  final_status := public.sos_hero_application_refresh_status(a.id);
  missing := public.sos_hero_application_missing(a.id);
  -- 3 base documents + service documents + 5 agreements; the client shows the exact list.
  total := 3 + 5
    + (case when 'tow' = any(coalesce(a.launch_services,'{}')) then 2 else 0 end)
    + (case when coalesce(a.launch_services,'{}') && array['tow','lockout'] then 1 else 0 end)
    + (case when coalesce(a.launch_services,'{}') && array['fuel','jump','flat','lockout'] then 1 else 0 end);
  return jsonb_build_object('application_id',a.id,'document_type',p_document_type,'missing',missing,
    'required_uploaded',total-jsonb_array_length(missing),'required_total',total,'status',final_status);
end $$;

-- Hero signs one agreement. Electronic signature consent comes first; the background check
-- authorization only after the standalone disclosure is acknowledged.
create or replace function public.sos_hero_sign_application_agreement(
  p_application_id uuid, p_agreement_key text, p_version text, p_text_sha256 text, p_signed_name text, p_user_agent text default null)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','public'
as $$
declare a public.sos_hero_applications%rowtype; nm text := lower(btrim(coalesce(p_signed_name,''))); final_status text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into a from public.sos_hero_applications where id=p_application_id and source_auth_id=auth.uid() for update;
  if not found then raise exception 'Bound Hero application required' using errcode='42501'; end if;
  if p_agreement_key not in ('esign_consent','contractor_agreement','background_disclosure','background_authorization','safety_rules') then raise exception 'Unknown agreement'; end if;
  if p_version is distinct from public.sos_hero_agreement_version() then raise exception 'This agreement was updated. Reload the page to sign the current version.'; end if;
  if p_text_sha256 is null or p_text_sha256 !~ '^[0-9a-f]{64}$' then raise exception 'Agreement fingerprint missing'; end if;
  if length(nm) < 3 or length(nm) > 120 then raise exception 'Type your full legal name to sign'; end if;
  if coalesce(btrim(a.first_name),'') <> '' and position(lower(btrim(a.first_name)) in nm) = 0 then raise exception 'Type your full name as it appears on your application'; end if;
  if coalesce(btrim(a.last_name),'') <> '' and position(lower(btrim(a.last_name)) in nm) = 0 then raise exception 'Type your full name as it appears on your application'; end if;
  if p_agreement_key <> 'esign_consent' and not exists (select 1 from public.sos_hero_application_agreements where application_id=a.id and agreement_key='esign_consent' and version=p_version) then
    raise exception 'Agree to sign electronically first';
  end if;
  if p_agreement_key = 'background_authorization' and not exists (select 1 from public.sos_hero_application_agreements where application_id=a.id and agreement_key='background_disclosure' and version=p_version) then
    raise exception 'Read the background check disclosure first';
  end if;
  insert into public.sos_hero_application_agreements(application_id,auth_id,agreement_key,version,text_sha256,signed_name,user_agent)
    values(a.id,auth.uid(),p_agreement_key,p_version,p_text_sha256,btrim(p_signed_name),left(p_user_agent,400))
    on conflict (application_id,agreement_key,version) do nothing;
  if p_agreement_key in ('background_authorization') then
    update public.sos_hero_applications set background_consent = true where id = a.id;
  end if;
  if p_agreement_key = 'contractor_agreement' then
    update public.sos_hero_applications set terms_accepted = true where id = a.id;
  end if;
  final_status := public.sos_hero_application_refresh_status(a.id);
  return jsonb_build_object('application_id',a.id,'status',final_status,'missing',public.sos_hero_application_missing(a.id),
    'signed',(select coalesce(jsonb_agg(jsonb_build_object('agreement_key',agreement_key,'version',version,'signed_at',signed_at,'signed_name',signed_name) order by signed_at),'[]'::jsonb)
              from public.sos_hero_application_agreements where application_id=a.id and version=p_version));
end $$;

-- Hero reads their own signatures and what is still missing.
create or replace function public.sos_hero_application_agreements_status(p_application_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public'
as $$
declare a public.sos_hero_applications%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into a from public.sos_hero_applications where id=p_application_id and (source_auth_id=auth.uid() or private.is_marketplace_operator(auth.uid()));
  if not found then raise exception 'Bound Hero application required' using errcode='42501'; end if;
  return jsonb_build_object('application_id',a.id,'status',a.status,'version',public.sos_hero_agreement_version(),
    'first_name',a.first_name,'last_name',a.last_name,'launch_services',coalesce(a.launch_services,'{}'),
    'missing',public.sos_hero_application_missing(a.id),
    'signed',(select coalesce(jsonb_agg(jsonb_build_object('agreement_key',agreement_key,'version',version,'signed_at',signed_at,'signed_name',signed_name,'text_sha256',text_sha256) order by signed_at),'[]'::jsonb)
              from public.sos_hero_application_agreements where application_id=a.id));
end $$;

revoke all on function public.sos_hero_sign_application_agreement(uuid,text,text,text,text,text) from public, anon;
revoke all on function public.sos_hero_application_agreements_status(uuid) from public, anon;
grant execute on function public.sos_hero_sign_application_agreement(uuid,text,text,text,text,text) to authenticated;
grant execute on function public.sos_hero_application_agreements_status(uuid) to authenticated;
grant execute on function public.sos_hero_submit_application_document(uuid,text,text) to authenticated;
