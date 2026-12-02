import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Apple Guideline 1.5: the App Store Support URL must let anyone contact support, signed in or not.
// Apple rejected GOOD TIMES (July 2026) for a support page without contact details; S.O.S. must not repeat it.
test('support page shows a public support email before the sign-in gate', () => {
  const page = fs.readFileSync(new URL('../src/app/support/page.jsx', import.meta.url), 'utf8')
  const contact = page.indexOf('mailto:help@superherosonstandby.com')
  const gate = page.indexOf('signedIn===false?')
  assert.ok(contact > 0, 'public mailto link to help@superherosonstandby.com')
  assert.ok(gate > contact, 'contact block renders for everyone, ahead of the signed-in/signed-out branch')
  assert.doesNotMatch(page, /help@thesuperherosonstandby\.com/)
})
