import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const packageLock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));

// Security floor, not an exact pin: patch releases above the remediated floor must pass.
const FLOOR = '16.4.5';
const atLeast = (version, floor) => {
  const a = String(version).split('.').map(Number), b = floor.split('.').map(Number);
  for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i]; }
  return true;
};

test('S.O.S. runtime is pinned at the current remediated Next.js security floor', () => {
  const next = packageJson.dependencies.next;
  assert.match(next, /^\d+\.\d+\.\d+$/, 'next is pinned to an exact version');
  assert.ok(atLeast(next, FLOOR), `next ${next} is at or above the ${FLOOR} security floor`);
  assert.equal(packageLock.packages?.['']?.dependencies?.next, next);
  assert.equal(packageLock.packages?.['node_modules/next']?.version, next);
  assert.equal(packageJson.overrides?.sharp, '0.35.5');
  assert.equal(packageLock.packages?.['node_modules/sharp']?.version, '0.35.5');
  assert.doesNotMatch(packageJson.dependencies.next, /canary|alpha|beta|rc/i);
});
