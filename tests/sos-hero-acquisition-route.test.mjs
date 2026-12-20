import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
test('S.O.S. acquisition short paths preserve existing hero and drive redirects',()=>{
 const a=config.redirects.filter(r=>r.source.startsWith('/get-hero'));
 assert.equal(a.length,120);assert.equal(new Set(a.map(r=>r.source)).size,a.length);
 assert.ok(a.every(r=>r.permanent===false&&r.destination.startsWith('https://wfkohcwxxsrhcxhepfql.supabase.co/functions/v1/marketing-link-redirect?c=sos-email-')));
 assert.ok(config.redirects.some(r=>r.source==='/drive'&&r.destination.includes('/hero/apply/')));
 assert.ok(!a.some(r=>r.source==='/hero'));
});
test('standalone use is recorded separately from install click',()=>{const s=readFileSync(new URL('../src/components/KHGTrackingHost.jsx',import.meta.url),'utf8');assert.ok(s.includes("variant:'first_standalone_open'"));assert.ok(s.includes("navigator.standalone===true"));assert.ok(s.includes("if(ok)setStored(key,'1')"));});