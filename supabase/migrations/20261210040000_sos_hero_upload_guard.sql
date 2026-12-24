-- Guard: any Hero credential file that lands in storage is saved to its
-- application by the database itself, so a page that stops halfway (reload,
-- lost signal, unlinked sign-in) can never leave a file unsaved again.
-- Only the file's own uploader is trusted: the storage owner must match the
-- account in the path, and an unlinked application is linked only when that
-- account's confirmed email matches the application email.

create or replace function private.sos_hero_register_upload(p_name text, p_owner text)
returns boolean
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $$
declare
  uid uuid; app_id uuid; doc_type text; a public.sos_hero_applications%rowtype;
begin
  if p_name is null or p_name not like 'applications/%' or position('..' in p_name) > 0 then return false; end if;
  begin
    uid := split_part(p_name,'/',2)::uuid;
    app_id := split_part(p_name,'/',3)::uuid;
  exception when others then return false; end;
  doc_type := split_part(p_name,'/',4);
  if split_part(p_name,'/',5) = '' then return false; end if;
  if p_owner is null or p_owner <> uid::text then return false; end if;
  if doc_type not in ('government_id','drivers_license','selfie','insurance','commercial_insurance','vehicle_registration',
                      'business_license','certification','vehicle_photo','equipment_photo','other') then return false; end if;

  select * into a from public.sos_hero_applications where id = app_id for update;
  if not found then return false; end if;
  if a.source_auth_id is null then
    if not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null and lower(u.email) = lower(a.email)) then
      return false;
    end if;
    update public.sos_hero_applications set source_auth_id = uid, updated_at = now() where id = a.id;
  elsif a.source_auth_id <> uid then
    return false;
  end if;

  insert into public.sos_hero_application_documents(application_id, auth_id, document_type, storage_path)
  values (a.id, uid, doc_type, p_name) on conflict (storage_path) do nothing;
  perform public.sos_hero_application_refresh_status(a.id);
  return true;
end $$;

revoke all on function private.sos_hero_register_upload(text, text) from public, anon, authenticated;

create or replace function private.sos_hero_register_upload_trigger()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $$
begin
  begin
    perform private.sos_hero_register_upload(new.name, coalesce(new.owner_id, new.owner::text));
  exception when others then
    raise warning 'sos_hero_register_upload failed for %: %', new.name, sqlerrm;  -- never block the upload itself
  end;
  return new;
end $$;

revoke all on function private.sos_hero_register_upload_trigger() from public, anon, authenticated;

drop trigger if exists sos_hero_register_upload on storage.objects;
create trigger sos_hero_register_upload
  after insert on storage.objects
  for each row
  when (new.bucket_id = 'marketplace-verification' and new.name like 'applications/%')
  execute function private.sos_hero_register_upload_trigger();

-- One-time sweep: save the newest unsaved file of each type that predates this guard.
do $$
declare r record;
begin
  for r in
    select distinct on (split_part(o.name,'/',3), split_part(o.name,'/',4)) o.name, coalesce(o.owner_id, o.owner::text) owner
      from storage.objects o
     where o.bucket_id = 'marketplace-verification' and o.name like 'applications/%'
       and not exists (select 1 from public.sos_hero_application_documents d
                        where d.application_id::text = split_part(o.name,'/',3)
                          and d.document_type = split_part(o.name,'/',4))
     order by split_part(o.name,'/',3), split_part(o.name,'/',4), o.created_at desc
  loop
    perform private.sos_hero_register_upload(r.name, r.owner);
  end loop;
end $$;
