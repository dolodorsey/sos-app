import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const page = readFileSync(new URL('../public/team/index.html', import.meta.url), 'utf8')

test('teammate page tabs never replace the private link', () => {
  assert.doesNotMatch(page, /href="#(calls|tasks|social|schedule|open|close|folders|nda|perks|done)"/, 'no section links that overwrite #t=')
  assert.doesNotMatch(page, /addEventListener\("hashchange", \(\) => location\.reload\(\)\)/)
  assert.match(page, /history\.replaceState/)
  assert.match(page, /#t=\(\[0-9a-f\]\{48\}\)\(\?:&v=/)
})

test('teammate page shows S.O.S. only', () => {
  assert.doesNotMatch(page, /shop\.bodega|KLIQUE|FAMILY|for your companies/)
  assert.match(page, /function sosOnly\(d\)/)
  assert.match(page, /me = sosOnly\(j\.me\)/)
})

test('teammate page is laid out like the Focus board', () => {
  for (const t of ['"today"', '"calls"', '"tasks"', '"social"', '"close"', '"info"']) assert.ok(page.includes(`[${t},`), t)
  assert.match(page, /fonts\/Geist-SemiBold\.woff2/)
})
