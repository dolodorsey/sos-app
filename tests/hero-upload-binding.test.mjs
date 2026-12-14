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
