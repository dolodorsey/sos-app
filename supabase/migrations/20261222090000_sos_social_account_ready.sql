-- S.O.S. sign-in with Google, Apple, Facebook or a phone number (Dec 22, 2026).
-- Accounts made by those sign-ins carry no S.O.S. label, so the sign-up trigger parks them.
-- This gives the signed-in person their S.O.S. account (CIVILLIAN side) on first sign-in.
-- It only ever acts on the caller's own login and never changes an existing account's role.
create or replace function public.sos_social_account_ready()
returns jsonb language plpgsql security definer
set search_path to 'pg_catalog','public','private','auth'
as $$
declare v_uid uuid := auth.uid(); u auth.users%rowtype; v_row public.sos_users%rowtype; v_name text; v_first text; v_last text;
begin
  if v_uid is null then raise exception 'Sign in first' using errcode='42501'; end if;
  select * into v_row from public.sos_users where auth_id=v_uid limit 1;
  if found then return jsonb_build_object('id',v_row.id,'role',v_row.role,'created',false); end if;
  select * into u from auth.users where id=v_uid;
  v_name := nullif(btrim(coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', '')), '');
  v_first := nullif(split_part(coalesce(v_name,''),' ',1),'');
  v_last := nullif(btrim(substr(coalesce(v_name,''), length(coalesce(v_first,''))+1)),'');
  insert into public.sos_users(auth_id,email,phone,first_name,last_name,role,referral_code)
  values(v_uid, u.email, nullif(u.phone,''), v_first, v_last, 'citizen', lower(substring(md5(v_uid::text) from 1 for 8)))
  on conflict(auth_id) do update set updated_at=now()
  returning * into v_row;
  update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data,'{}'::jsonb) || jsonb_build_object('app','sos')
  where id=v_uid and coalesce(raw_user_meta_data->>'app','')='';
  return jsonb_build_object('id',v_row.id,'role',v_row.role,'created',true);
end $$;
revoke all on function public.sos_social_account_ready() from public, anon;
grant execute on function public.sos_social_account_ready() to authenticated;
