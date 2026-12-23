import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The site is a static export: route handlers must be force-static, the opt-in form must post straight to the
// insert-only sms_optins table, and the extensionless files must be served as HTML, not downloads.
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
test('SMS opt-in and SMS Terms pages work on the static export', () => {
  for (const p of ['src/app/sms/route.js', 'src/app/sms-terms/route.js']) {
    const s = read(p)
    assert.match(s, /export const dynamic = 'force-static'/)
    assert.doesNotMatch(s, /export async function POST/)
    assert.match(s, /"domain": "superherosonstandby\.com"/)
  }
  assert.match(read('src/app/sms/route.js'), /renderPage\('sms', BRAND, 'client'\)/)
  const vercel = JSON.parse(read('vercel.json'))
  for (const src of ['/sms', '/sms-terms']) {
    const rule = (vercel.headers || []).find(h => h.source === src)
    assert.ok(rule?.headers.some(h => h.key === 'Content-Type' && /text\/html/.test(h.value)), `${src} served as HTML`)
  }
})
