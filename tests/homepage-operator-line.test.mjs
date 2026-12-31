import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The SMS registration names Washington Parq LLC as the operator, so the web
// homepage footer must say so, as the app's own footer does.
test('homepage footer names the operator, Washington Parq LLC', () => {
  const src = readFileSync(new URL('../src/components/SOSHome.jsx', import.meta.url), 'utf8');
  const footer = src.slice(src.indexOf('<footer className="sh-footer">'), src.indexOf('</footer>'));
  assert.ok(footer.includes('Operated by Washington Parq LLC'));
});
