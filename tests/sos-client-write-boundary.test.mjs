// SOS-SECURITY-001 / SOS-SEC-001 + SOS-SEC-002 guards (Dec 15, 2026).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const sql = fs
  .readFileSync(path.resolve('supabase/migrations/20261215090000_sos_client_write_boundary_guard.sql'), 'utf8')
  .toLowerCase();
// Same text without "--" comments, for the negative checks.
const code = sql.replace(/--[^\n]*/g, '');

const RELATIONS = [
  'sos_ambassador_tiers', 'sos_directory_areas', 'sos_directory_intake', 'sos_directory_service_types',
  'sos_onboarding_packets', 'sos_onboarding_progress', 'sos_onboarding_steps', 'sos_packet_audiences',
  'sos_packet_library', 'sos_personnel_directory', 'sos_personnel_types', 'sos_role_assignment_register',
  'sos_social_schedule', 'sos_directory_provider_grid', 'sos_directory_summary', 'sos_onboarding_board',
];

test('every flagged S.O.S. relation loses anon/PUBLIC writes and authenticated TRUNCATE', () => {
  for (const rel of RELATIONS) {
    assert.match(code, new RegExp(`revoke insert, update, delete, truncate on table public\\.${rel}\\s+from anon, public;`), rel);
    assert.match(code, new RegExp(`revoke truncate on table public\\.${rel}\\s+from authenticated;`), rel);
  }
});

test('an event-trigger guard re-applies the boundary on every new or re-granted sos_* relation', () => {
  assert.match(code, /create or replace function private\.sos_enforce_client_write_boundary\(\)\s+returns event_trigger/);
  assert.match(code, /create event trigger sos_enforce_client_write_boundary\s+on ddl_command_end/);
  for (const tag of ['create table', 'create view', 'create materialized view', 'grant']) {
    assert.ok(code.includes(`'${tag}'`), `guard fires on ${tag}`);
  }
  assert.match(code, /c\.relname like 'sos\\_%'/, 'guard is scoped to the S.O.S. namespace');
  assert.match(code, /exception when others then\s+raise warning/, 'guard can never block unrelated DDL');
});

test('migration is non-destructive, grants nothing to clients and stays brand-isolated', () => {
  assert.doesNotMatch(code, /\bgrant\s+[a-z ,]+\s+to\s+(anon|authenticated|public)/);
  assert.doesNotMatch(code, /\b(drop\s+table|truncate\s+table\s+public|delete\s+from|insert\s+into|update\s+public\.)/);
  assert.doesNotMatch(code, /\boc_/, 'S.O.S. functions must not reference ON CALL objects');
  assert.doesNotMatch(code, /alter default privileges/, 'shared default privileges are not changed here');
});

test('Secret Leak Gate exceptions are reviewed fingerprints, never broad path or rule allowlists', () => {
  const lines = fs.readFileSync(path.resolve('.gitleaksignore'), 'utf8').split('\n')
    .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  assert.ok(lines.length > 0);
  for (const l of lines) {
    // commit:file:rule:line, pinned to one historical commit
    assert.match(l, /^[0-9a-f]{40}:[^:]+:(jwt|generic-api-key):\d+$/, `unreviewed or broad entry: ${l}`);
  }
  assert.ok(!fs.existsSync(path.resolve('.gitleaks.toml')), 'no rule-level allowlist config');
});
