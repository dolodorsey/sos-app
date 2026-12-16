import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/app/hero/apply/page.jsx', import.meta.url), 'utf8');
const edge = readFileSync(new URL('../supabase/functions/submit-sos-hero-application/index.ts', import.meta.url), 'utf8');

test('Hero SMS consent is separate, unchecked, and optional', () => {
  assert.match(page, /smsConsent:false/);
  assert.match(page, /Yes, text me about my S\.O\.S\. application, onboarding, and dispatch work\./);
  assert.match(page, /Washington Parq LLC \(Superheros On Standby\), operating S\.O\.S\. — Superheros On Standby/);
  assert.match(page, /Reply STOP to opt out at any time\. Reply HELP for help\. Consent is not a condition of applying, receiving work, or any purchase\./);
  assert.match(page, /https:\/\/superherosonstandby\.com\/privacy/);
  assert.match(page, /https:\/\/superherosonstandby\.com\/terms/);
  const canNext = page.match(/const canNext=\[.*?\];/s)?.[0] || '';
  assert.doesNotMatch(canNext, /smsConsent/);
  assert.ok(page.indexOf('Mobile phone') < page.indexOf('Yes, text me'));
});

test('consent state is stored with the application', () => {
  assert.match(page, /SMS_CONSENT_RECORD/);
  assert.match(page, /sms_eligible:form\.smsConsent===true/);
  assert.match(page, /disclosure_version:SMS_DISCLOSURE_VERSION/);
  assert.match(page, /source_url:SMS_SOURCE_URL/);
  assert.match(page, /opt_out_state:'none_recorded'/);
  assert.match(edge, /sms_consent:/);
  assert.match(edge, /server_recorded_at:new Date\(\)\.toISOString\(\)/);
});
