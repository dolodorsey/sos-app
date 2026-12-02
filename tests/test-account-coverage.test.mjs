import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// App Review (Guideline 2.1): the App Review demo account is a test account paired only with the
// in-house test Hero, so the reviewer can place a request without touching real Heroes or customers.
const host = fs.readFileSync(new URL('../src/components/SOSCustomerCoverageStatusHost.jsx', import.meta.url), 'utf8')
const guard = fs.readFileSync(new URL('../supabase/migrations/20261125110000_sos_test_accounts_stay_separate.sql', import.meta.url), 'utf8')

test('only test accounts skip the client coverage lock', () => {
  assert.match(host, /app_metadata/)
  assert.match(host, /test_account===true/)
  assert.match(host, /const available=tester\|\|\(map\.has\(key\)&&Boolean\(map\.get\(key\)\)\)/)
  assert.match(host, /Test Hero coverage/)
})

test('the database still keeps test and real accounts apart and enforces per-service coverage', () => {
  assert.match(guard, /sos_is_test_auth\(u\.auth_id\) = v_test/)
  assert.match(guard, /Test Heroes only serve test customers, and real Heroes only serve real customers/)
})
