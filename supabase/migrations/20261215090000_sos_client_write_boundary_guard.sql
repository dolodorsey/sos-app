-- SOS-SECURITY-001 / SOS-SEC-002 (Dec 15, 2026): restore SHARED_BACKEND_BOUNDARY.md invariant 3.
--
-- Finding: private.marketplace_namespace_isolation_audit() returned ok=false. 16 S.O.S. relations
-- (directory, onboarding, packets, ambassador tiers, social schedule, role register; created directly
-- in the database, outside this repo) inherited the public schema's default privileges, which give
-- anon INSERT/UPDATE/DELETE/TRUNCATE and authenticated TRUNCATE on every new object.
-- Row security (enabled, no policies) already denied row-level access: a read-only test as anon saw 0
-- rows. TRUNCATE ignores row security, so these grants were one layer away from data loss.
--
-- Behaviour change: none. No policy exists on these tables, so anon/authenticated row access was
-- already denied. SELECT grants are left in place on purpose (they return nothing under row security,
-- and removing them would turn empty results into errors on the three security_invoker views).

-- 1. Remove the inherited write grants.
revoke insert, update, delete, truncate on table public.sos_ambassador_tiers          from anon, public;
revoke insert, update, delete, truncate on table public.sos_directory_areas           from anon, public;
revoke insert, update, delete, truncate on table public.sos_directory_intake          from anon, public;
revoke insert, update, delete, truncate on table public.sos_directory_service_types   from anon, public;
revoke insert, update, delete, truncate on table public.sos_onboarding_packets        from anon, public;
revoke insert, update, delete, truncate on table public.sos_onboarding_progress       from anon, public;
revoke insert, update, delete, truncate on table public.sos_onboarding_steps          from anon, public;
revoke insert, update, delete, truncate on table public.sos_packet_audiences          from anon, public;
revoke insert, update, delete, truncate on table public.sos_packet_library            from anon, public;
revoke insert, update, delete, truncate on table public.sos_personnel_directory       from anon, public;
revoke insert, update, delete, truncate on table public.sos_personnel_types           from anon, public;
revoke insert, update, delete, truncate on table public.sos_role_assignment_register  from anon, public;
revoke insert, update, delete, truncate on table public.sos_social_schedule           from anon, public;
revoke insert, update, delete, truncate on table public.sos_directory_provider_grid   from anon, public;
revoke insert, update, delete, truncate on table public.sos_directory_summary         from anon, public;
revoke insert, update, delete, truncate on table public.sos_onboarding_board          from anon, public;

revoke truncate on table public.sos_ambassador_tiers          from authenticated;
revoke truncate on table public.sos_directory_areas           from authenticated;
revoke truncate on table public.sos_directory_intake          from authenticated;
revoke truncate on table public.sos_directory_service_types   from authenticated;
revoke truncate on table public.sos_onboarding_packets        from authenticated;
revoke truncate on table public.sos_onboarding_progress       from authenticated;
revoke truncate on table public.sos_onboarding_steps          from authenticated;
revoke truncate on table public.sos_packet_audiences          from authenticated;
revoke truncate on table public.sos_packet_library            from authenticated;
revoke truncate on table public.sos_personnel_directory       from authenticated;
revoke truncate on table public.sos_personnel_types           from authenticated;
revoke truncate on table public.sos_role_assignment_register  from authenticated;
revoke truncate on table public.sos_social_schedule           from authenticated;
revoke truncate on table public.sos_directory_provider_grid   from authenticated;
revoke truncate on table public.sos_directory_summary         from authenticated;
revoke truncate on table public.sos_onboarding_board          from authenticated;

-- 2. Guard so it cannot recur: after any CREATE or GRANT, strip anon/PUBLIC write grants and
--    authenticated TRUNCATE from every public sos_* relation. Scoped to the S.O.S. namespace only.
--    Never raises: a failure becomes a WARNING so it can never block unrelated DDL.
create or replace function private.sos_enforce_client_write_boundary()
returns event_trigger
language plpgsql
set search_path = pg_catalog
as $$
declare
  r record;
begin
  for r in
    select c.oid::regclass as rel
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname like 'sos\_%' escape '\'
      and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and (
        pg_catalog.has_table_privilege('anon', c.oid, 'INSERT')
        or pg_catalog.has_table_privilege('anon', c.oid, 'UPDATE')
        or pg_catalog.has_table_privilege('anon', c.oid, 'DELETE')
        or pg_catalog.has_table_privilege('anon', c.oid, 'TRUNCATE')
        or pg_catalog.has_table_privilege('authenticated', c.oid, 'TRUNCATE')
      )
  loop
    begin
      execute pg_catalog.format('revoke insert, update, delete, truncate on table %s from anon, public', r.rel);
      execute pg_catalog.format('revoke truncate on table %s from authenticated', r.rel);
      raise notice 'S.O.S. write boundary: removed client write grants on %', r.rel;
    exception when others then
      raise warning 'S.O.S. write boundary: could not revoke on % (%)', r.rel, sqlerrm;
    end;
  end loop;
exception when others then
  raise warning 'S.O.S. write boundary guard skipped (%)', sqlerrm;
end;
$$;

revoke all on function private.sos_enforce_client_write_boundary() from public, anon, authenticated;

drop event trigger if exists sos_enforce_client_write_boundary;
create event trigger sos_enforce_client_write_boundary
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO', 'CREATE VIEW',
               'CREATE MATERIALIZED VIEW', 'CREATE FOREIGN TABLE', 'GRANT')
  execute function private.sos_enforce_client_write_boundary();
