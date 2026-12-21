import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const page=readFileSync(new URL('../src/app/ops/marketplace/page.jsx',import.meta.url),'utf8');
const map=readFileSync(new URL('../src/app/ops/marketplace/LiveMap.jsx',import.meta.url),'utf8');
const sql=readFileSync(new URL('../supabase/migrations/20261221000000_sos_ops_civillians_and_live_map.sql',import.meta.url),'utf8');

test('live marketplace function stays operator-only', ()=>{
  assert.match(sql,/is_marketplace_operator\(auth\.uid\(\)\)/);
  assert.match(sql,/revoke all on function public\.sos_ops_marketplace_live\(\) from public, anon/);
  assert.match(sql,/security definer/);
  assert.match(sql,/revoke all on function public\.sos_ops_marketplace_snapshot_service\(\) from public, anon, authenticated/);
  assert.match(sql,/grant execute on function public\.sos_ops_marketplace_snapshot_service\(\) to service_role/);
});

test('live marketplace returns every CIVILLIAN and map points', ()=>{
  assert.match(sql,/'civillians'/);
  assert.match(sql,/u\.role='citizen'/);
  assert.match(sql,/'lat',h\.last_lat,'lng',h\.last_lng/);
  assert.match(sql,/'lat',x\.pickup_lat,'lng',x\.pickup_lng/);
  assert.match(sql,/coalesce\(u\.is_demo,false\)=false/);
});

test('admin page shows the map and the CIVILLIANS list', ()=>{
  assert.match(page,/LiveMap/);
  assert.match(page,/CIVILLIANS · EVERY CUSTOMER ACCOUNT/);
  assert.match(page,/In a rescue now/);
  assert.doesNotMatch(page,/CIVILIAN[^L]/);
});

test('map popups escape names and addresses', ()=>{
  assert.match(map,/const esc=/);
  assert.doesNotMatch(map,/\$\{h\.name\}|\$\{x\.customer\}|\$\{x\.address\}/);
});
