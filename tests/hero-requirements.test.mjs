import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { requiredDocs, requiredAgreements, AGREEMENT_KEYS, AGREEMENT_VERSION, signatureMatches, safetyText, FCRA_SUMMARY_URL } from '../src/lib/sosHeroRequirements.js';

const sql = readFileSync(new URL('../supabase/migrations/20261203090000_sos_hero_agreements_and_service_docs.sql', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/app/hero/apply/page.jsx', import.meta.url), 'utf8');
const questions = readFileSync(new URL('../src/lib/sosServiceQuestions.js', import.meta.url), 'utf8');
const keys = list => list.map(d => d.key);

test('every Hero uploads license, selfie and auto insurance', () => {
  assert.deepEqual(keys(requiredDocs([])), ['drivers_license', 'selfie', 'insurance']);
});

test('tow needs commercial insurance with on-hook, truck registration and proof of trade', () => {
  const k = keys(requiredDocs(['tow']));
  for (const need of ['commercial_insurance', 'vehicle_registration', 'trade_proof']) assert.ok(k.includes(need), need);
  assert.match(requiredDocs(['tow']).find(d => d.key === 'commercial_insurance').hint, /on-hook/);
});

test('lockout needs proof of trade and tool photo; gas, jump and flat need an equipment photo', () => {
  assert.ok(keys(requiredDocs(['lockout'])).includes('trade_proof'));
  for (const id of ['fuel', 'jump', 'flat', 'lockout']) assert.ok(keys(requiredDocs([id])).includes('equipment_photo'), id);
  assert.ok(!keys(requiredDocs(['fuel'])).includes('trade_proof'));
});

test('database requirement list mirrors the app', () => {
  for (const k of ['drivers_license', 'selfie', 'insurance', 'commercial_insurance', 'vehicle_registration', 'trade_proof', 'equipment_photo']) {
    assert.match(sql, new RegExp(`array_append\\(missing, '${k}'\\)`), k);
  }
  for (const k of AGREEMENT_KEYS) assert.ok(sql.includes(`'${k}'`), k);
  assert.ok(sql.includes(`select '${AGREEMENT_VERSION}'::text`), 'same agreement version in database');
  assert.match(sql, /svc && array\['fuel','jump','flat','lockout'\]/);
  assert.match(sql, /svc && array\['tow','lockout'\]/);
});

test('five agreements; e-sign first; background disclosure stands alone', () => {
  const list = requiredAgreements(['tow', 'lockout', 'fuel']);
  assert.deepEqual(list.map(a => a.key), AGREEMENT_KEYS);
  const disclosure = list.find(a => a.key === 'background_disclosure');
  assert.equal(disclosure.standalone, true);
  assert.doesNotMatch(disclosure.text, /waive|release|liab|indemn|arbitrat/i, 'disclosure contains only the disclosure');
  const auth = list.find(a => a.key === 'background_authorization');
  assert.match(auth.text, /Summary of Your Rights Under the Fair Credit Reporting Act/);
  assert.equal(auth.link.href, FCRA_SUMMARY_URL);
  assert.match(sql, /Agree to sign electronically first/);
  assert.match(sql, /Read the background check disclosure first/);
});

test('contractor agreement keeps the independent contractor basics and no money figures', () => {
  const text = requiredAgreements([]).find(a => a.key === 'contractor_agreement').text;
  for (const needle of [/not an employee/i, /does not set your hours/i, /accept or decline any job/i, /work for anyone else/i, /provide and pay for your own vehicle/i, /Form 1099/, /on-hook/i, /USDOT/, /not 911/i, /Georgia law/]) assert.match(text, needle);
  assert.doesNotMatch(text, /\$\s?\d|\d+\s?%|percent/i, 'no dollar amounts or percentages');
});

test('safety rules follow the services picked', () => {
  assert.match(safetyText(['lockout']), /check the customer’s photo ID against the registration/);
  assert.match(safetyText(['fuel']), /8 gallons or less/);
  assert.doesNotMatch(safetyText(['jump']), /Towing:/);
});

test('typed signature must match the applicant name', () => {
  assert.equal(signatureMatches('Test M Hero', 'Test', 'Hero'), true);
  assert.equal(signatureMatches('Someone Else', 'Test', 'Hero'), false);
  assert.equal(signatureMatches('TH', 'Test', 'Hero'), false);
});

test('sign-up page signs through the database and records the text fingerprint', () => {
  assert.match(page, /rpc\/sos_hero_sign_application_agreement/);
  assert.match(page, /p_text_sha256:hash/);
  assert.match(page, /rpc\/sos_hero_application_agreements_status/);
  assert.match(page, /Sign the one above first/);
});

test('lockout requests tell the customer about the ID check', () => {
  assert.match(questions, /lockout: 'Have your ID ready\. Your Hero checks it against the registration/);
  const customer = readFileSync(new URL('../src/components/SOSCustomerMobilityApp.jsx', import.meta.url), 'utf8');
  assert.match(customer, /noteFor\(service\)&&<div className="sos2-choice-alert sos2-service-note">/);
});
