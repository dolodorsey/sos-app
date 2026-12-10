import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isExistingAccount } from '../src/lib/sosAuthEmail.js';

// Supabase returns this placeholder (and sends no email) when the email is already registered.
test('placeholder user with no identities is an existing account', () => {
  assert.equal(isExistingAccount({ id: 'x', email: 'a@b.co', identities: [] }), true);
  assert.equal(isExistingAccount({ user: { id: 'x', identities: [] } }), true);
});

test('a real new sign-up is not an existing account', () => {
  assert.equal(isExistingAccount({ id: 'x', identities: [{ provider: 'email' }] }), false);
  assert.equal(isExistingAccount({ access_token: 't', user: { identities: [{ provider: 'email' }] } }), false);
  assert.equal(isExistingAccount({}), false);
  assert.equal(isExistingAccount(null), false);
});

test('every sign-up form checks for existing accounts', () => {
  for (const file of [
    'src/components/SOSAuthConfirmationGuard.jsx',
    'src/components/SOSCustomerMobilityApp.jsx',
    'src/components/SOSApp.jsx',
    'src/app/hero/apply/page.jsx',
    'src/app/hero/claim/page.jsx',
  ]) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(source, /isExistingAccount\(/, `${file} must handle an email that already has an account`);
  }
});
