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

test('teammate page draws one company at a time', () => {
  assert.doesNotMatch(page, /shop\.bodega|KLIQUE|FAMILY|for your companies/)
  assert.match(page, /function pickCo\(slug\)/)
  assert.match(page, /full = j\.me; pickCo\(co\)/)
  assert.match(page, /by\[co\], same = \{\}/, 'only the picked company block is drawn')
  assert.match(page, /\["key", "name", "relationship", "reports", "nda", "generated_at"\]/, 'only personal fields carry across companies')
  assert.match(page, /data-co=/)
})

test('teammate page is laid out like the Focus board', () => {
  for (const t of ['"today"', '"calls"', '"tasks"', '"social"', '"close"', '"info"']) assert.ok(page.includes(`[${t},`), t)
  assert.match(page, /fonts\/Geist-SemiBold\.woff2/)
})

test('call list is split into one tab per group of targets', () => {
  assert.match(page, /function callGroups\(\)/)
  assert.match(page, /data-gtab=/)
  assert.match(page, /n\.category \|\| "Other contacts"/, 'seat targets are grouped by their category')
  assert.match(page, /\(me\.calls \|\| \[\]\)\.forEach/, 'each named call list is its own tab')
  assert.doesNotMatch(page, /"All (lists|groups|targets)"/, 'no All view')
})
