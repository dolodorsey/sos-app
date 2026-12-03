import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SERVICE_QUESTIONS, serviceKey, questionsFor, missingAnswer, answerLines, QUESTION_ALERTS } from '../src/lib/sosServiceQuestions.js';

const customer = readFileSync(new URL('../src/components/SOSCustomerMobilityApp.jsx', import.meta.url), 'utf8');

test('every launch service asks its own questions, not one shared form', () => {
  for (const [name, key] of [['Towing', 'tow'], ['Fuel Delivery', 'fuel'], ['Jump Start', 'jump'], ['Flat Tire Help', 'flat'], ['Lockout', 'lockout']]) {
    assert.equal(serviceKey({ name }), key);
    assert.ok(questionsFor({ name }).length >= 3, `${name} has its own questions`);
  }
  const sets = Object.values(SERVICE_QUESTIONS).map(qs => qs.map(q => q.key).join(','));
  assert.equal(new Set(sets).size, sets.length, 'no two services share the same question set');
  assert.doesNotMatch(customer, /Tools \/ preparation notes/);
});

test('fuel delivery asks what kind of fuel, and requires it', () => {
  const fuel = questionsFor({ name: 'Fuel Delivery' });
  const type = fuel.find(q => q.key === 'fuelType');
  assert.ok(type.required);
  assert.deepEqual(type.options, ['Regular 87', 'Mid-grade 89', 'Premium 91–93', 'Diesel']);
  assert.equal(missingAnswer({ name: 'Fuel Delivery' }, {}).key, 'fuelType');
  assert.equal(missingAnswer({ name: 'Fuel Delivery' }, { fuelType: 'Diesel' }), null);
});

test('answers go into the Hero notes, and the request is blocked until required ones are answered', () => {
  assert.deepEqual(answerLines({ name: 'Fuel Delivery' }, { fuelType: 'Diesel', fuelAmount: '2 gallons' }), ['What kind of fuel: Diesel', 'How much fuel: 2 gallons']);
  assert.deepEqual(answerLines({ name: 'Flat Tire Help' }, { tireSize: '225/55R17' }), ['Tire size: 225/55R17']);
  assert.match(customer, /const missing=missingAnswer\(selected,requestDetails\.answers\);if\(missing\)throw/);
  assert.match(customer, /\.\.\.answerLines\(selected,requestDetails\.answers\)/);
  assert.equal(missingAnswer({ name: 'Towing' }, { towReason: 'Accident' }).key, 'towTo');
});

test('lockout with a child or pet inside tells them to call 911', () => {
  assert.match(QUESTION_ALERTS.inside['Child inside'], /call 911/);
  assert.match(QUESTION_ALERTS.inside['Pet inside'], /call 911/);
});
