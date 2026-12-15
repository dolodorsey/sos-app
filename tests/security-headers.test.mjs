// SOS-SECURITY-001 / SOS-SEC-009 (Dec 15, 2026): baseline security headers on every route.
// Live check before this change: only Strict-Transport-Security was sent.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const cfg = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
const all = (cfg.headers || []).find((h) => h.source === '/(.*)');
const get = (k) => all?.headers.find((h) => h.key.toLowerCase() === k.toLowerCase())?.value;

test('every route sends nosniff and a referrer policy that never leaks invite codes or query strings cross-site', () => {
  assert.ok(all, 'catch-all header rule exists');
  assert.equal(get('X-Content-Type-Options'), 'nosniff');
  assert.equal(get('Referrer-Policy'), 'strict-origin-when-cross-origin');
});

test('sosatl.com redirects are untouched by the header rule', () => {
  assert.ok(cfg.redirects.some((r) => r.destination.startsWith('https://superherosonstandby.com/hero/apply/')));
});
