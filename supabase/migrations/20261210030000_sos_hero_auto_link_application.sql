-- Hero uploads were saved to storage but never recorded on the application when the person came
-- back already signed in (the page reused the sign-in but never linked the application to it).
-- Every application function now links an unlinked application to the signed-in account first,
-- but only when that account's confirmed email matches the application email. An application
-- already linked to another account is never taken over.

create schema if not exists private;

create or replace function private.sos_hero_claim_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $$
declare uid uuid := auth.uid(); em text := lower(coalesce(auth.jwt()->>'email',''));
begin
  if uid is null or em = '' or p_application_id is null then return; end if;
  if not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null and lower(u.email) = em) then return; end if;
  update public.sos_hero_applications
     set source_auth_id = uid, updated_at = now()
   where id = p_application_id and source_auth_id is null and lower(email) = em;
end $$;

revoke all on function private.sos_hero_claim_application(uuid) from public, anon, authenticated;

do $$
declare f text; def text; patched text;
begin
  -- (sos_hero_application_notifications only lists messages; the calls below link first.)
  foreach f in array array['sos_hero_submit_application_document','sos_hero_application_document_status',
    'sos_hero_application_agreements_status','sos_hero_sign_application_agreement'] loop
    select pg_get_functiondef(p.oid) into def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = f;
    if def is null then raise exception 'function % not found', f; end if;
    if position('sos_hero_claim_application' in def) > 0 then continue; end if;
    patched := regexp_replace(def,
      '(if auth\.uid\(\) is null then\s+raise exception ''Authentication required'' using errcode=''42501'';\s+end if;)',
      '\1 perform private.sos_hero_claim_application(p_application_id);');
    if patched = def then raise exception 'auth check not found in %', f; end if;
    execute patched;
  end loop;
end $$;
