import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SERVICE_QUESTIONS, serviceKey, questionsFor, missingAnswer, answerLines, QUESTION_ALERTS } from '../src/lib/sosServiceQuestions.js';

const customer = readFileSync(new URL('../src/components/SOSCustomerMobilityApp.jsx', import.meta.url), 'utf8');

test('every launch service asks its own questions, not one shared form', () => {
  for (const [name, key] of [['Towing', 'tow'], ['Fuel Delivery', 'fuel'], ['Jump Start', 'jump'], ['Flat Tire Help', 'flat'], ['Lockout', 'lockout']]) {
    assert.equal(serviceKey({ name }), key);
    const count = questionsFor({ name }).length;
    assert.ok(count >= 1 && count <= 2, `${name} asks 1–2 quick questions (has ${count})`);
    for (const q of questionsFor({ name })) if (q.options) assert.ok(q.options.length <= 3, `${name}: ${q.key} keeps to 3 choices`);
  }
  const sets = Object.values(SERVICE_QUESTIONS).map(qs => qs.map(q => q.key).join(','));
  assert.equal(new Set(sets).size, sets.length, 'no two services share the same question set');
  assert.doesNotMatch(customer, /Tools \/ preparation notes/);
});

test('fuel delivery asks what kind of fuel, and requires it', () => {
  const fuel = questionsFor({ name: 'Fuel Delivery' });
  const type = fuel.find(q => q.key === 'fuelType');
  assert.ok(type.required);
  assert.deepEqual(type.options, ['Regular', 'Premium', 'Diesel']);
  assert.equal(missingAnswer({ name: 'Fuel Delivery' }, {}).key, 'fuelType');
  assert.equal(missingAnswer({ name: 'Fuel Delivery' }, { fuelType: 'Diesel' }), null);
});

test('answers go into the Hero notes, and the request is blocked until required ones are answered', () => {
  assert.deepEqual(answerLines({ name: 'Fuel Delivery' }, { fuelType: 'Diesel', fuelAmount: '2' }), ['What kind of fuel: Diesel', 'How many gallons: 2']);
  assert.match(customer, /const missing=missingAnswer\(selected,requestDetails\.answers\);if\(missing\)throw/);
  assert.match(customer, /\.\.\.answerLines\(selected,requestDetails\.answers\)/);
  assert.equal(missingAnswer({ name: 'Towing' }, { towReason: 'Accident' }).key, 'towTo');
});

test('lockout with a child or pet inside tells them to call 911', () => {
  assert.match(QUESTION_ALERTS.inside.Child, /call 911/);
  assert.match(QUESTION_ALERTS.inside.Pet, /call 911/);
});

test('request form stays easy to read: big type, one column', () => {
  const css = readFileSync(new URL('../src/components/sos-responsive-contract.css', import.meta.url), 'utf8');
  const px = sel => Number((css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{[^}]*?font-size:(\\d+)px')) || [])[1]);
  assert.ok(px('.sos2-intake-grid label') >= 18, 'question labels at least 18px');
  assert.ok(px('.sos2-choice legend') >= 18, 'choice questions at least 18px');
  assert.ok(px('.sos2-choice-row button') >= 17, 'choice buttons at least 17px');
  assert.ok(px('.sos2-intake-grid :where(input,select,textarea)') >= 16, 'inputs at least 16px (no iPhone zoom)');
  assert.match(css, /\.sos2-intake-grid \{ display:grid;grid-template-columns:1fr;/);
});
