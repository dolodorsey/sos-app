import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const page = readFileSync(new URL('../src/app/hero/apply/page.jsx', import.meta.url), 'utf8');
const mig = readFileSync(new URL('../supabase/migrations/20261210030000_sos_hero_auto_link_application.sql', import.meta.url), 'utf8');

test('restored sign-in links the application before loading private data', () => {
  assert.match(page, /if\(auth&&receipt\)ensureBound\(auth,receipt\)\.then\(\(\)=>loadPrivate\(auth,receipt\)\)/);
});

test('ensureBound uses the receipt token, falling back to the verified-email resume', () => {
  assert.match(page, /sos_hero_bind_application/);
  assert.match(page, /sos_hero_resume_application/);
});

test('uploads and signatures link first, and a document save retries once after relinking', () => {
  assert.match(page, /setUploading\(type\);setError\(''\);try\{await ensureBound\(\);/);
  assert.match(page, /const signAgreement=async\(\)=>\{[^}]*try\{await ensureBound\(\);/);
  assert.match(page, /Bound Hero application required\/i\.test\(rd\.message\|\|''\)\)\{boundFor\.current='';await ensureBound\(\);rr=await submitDoc\(\)/);
});

test('server auto-link only claims an unlinked application whose email matches a confirmed account', () => {
  assert.match(mig, /email_confirmed_at is not null/);
  assert.match(mig, /source_auth_id is null and lower\(email\) = em/);
  assert.match(mig, /revoke all on function private\.sos_hero_claim_application\(uuid\) from public, anon, authenticated/);
});

const guard = readFileSync(new URL('../supabase/migrations/20261210040000_sos_hero_upload_guard.sql', import.meta.url), 'utf8');

test('storage guard saves every Hero upload to its application without trusting other accounts', () => {
  assert.match(guard, /after insert on storage\.objects/);
  assert.match(guard, /new\.bucket_id = 'marketplace-verification' and new\.name like 'applications\/%'/);
  assert.match(guard, /if p_owner is null or p_owner <> uid::text then return false; end if;/);
  assert.match(guard, /elsif a\.source_auth_id <> uid then\s+return false;/);
  assert.match(guard, /email_confirmed_at is not null and lower\(u\.email\) = lower\(a\.email\)/);
});

test('storage guard can never block an upload', () => {
  assert.match(guard, /exception when others then\s+raise warning/);
});
