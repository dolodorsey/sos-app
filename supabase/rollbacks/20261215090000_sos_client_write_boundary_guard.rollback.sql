-- Rollback for 20261215090000_sos_client_write_boundary_guard.sql
-- Removes the guard only. The revoked client write grants are NOT restored on purpose:
-- restoring them would break SHARED_BACKEND_BOUNDARY.md invariant 3. If an S.O.S. relation truly
-- needs client writes, add a row-security policy plus an explicit grant to authenticated in a reviewed PR.
drop event trigger if exists sos_enforce_client_write_boundary;
drop function if exists private.sos_enforce_client_write_boundary();
