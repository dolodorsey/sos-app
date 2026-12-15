import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('standby Heroes can take jobs without faking their verification', () => {
  const sql = read('../supabase/migrations/20261215070000_sos_standby_activation_both_sides_live.sql');
  assert.match(sql, /add column if not exists standby_activated_at timestamptz/);
  assert.match(sql, /private\.sos_hero_dispatch_ready/);
  // The background check / license flags stay false for standby Heroes.
  assert.match(sql, /false,false,false,false,false,'pending',false,false,null,now\(\),'application_standby'/);
  // Silent: application status is never changed, so no notification fires.
  assert.doesNotMatch(sql, /update public\.sos_hero_applications\s+set status/);
});

test('customer requests, coverage and offers count standby Heroes; closest Hero first', () => {
  const sql = read('../supabase/migrations/20261215080000_sos_live_both_sides_dispatch_and_ops.sql');
  assert.match(sql, /sos_customer_request_supply_guard[\s\S]*private\.sos_hero_dispatch_ready\(h\)/);
  assert.match(sql, /h\.standby_activated_at is not null/);
  assert.match(sql, /'order by 5 asc,9 desc'/);
  assert.match(sql, /'order by ranked\.distance_miles asc,ranked\.match_score desc'/);
  const offer = read('../supabase/migrations/20261215081000_sos_offer_to_standby_heroes.sql');
  assert.match(offer, /private\.sos_hero_dispatch_ready\(h\) and coalesce\(h\.on_duty,false\)/);
});

test('Hero app lets standby Heroes patrol before payout setup', () => {
  const app = read('../src/components/SOSHeroMobilityApp.jsx');
  assert.match(app, /const canPatrol=Boolean\(verified\|\|hero\?\.standby_activated_at\)/);
  assert.match(app, /disabled=\{busy==='patrol'\|\|\(!hero\.on_duty&&!canPatrol\)\}/);
  assert.doesNotMatch(app, /Finish payout setup before going on patrol/);
});

test('admin has a live marketplace page linked from admin home', () => {
  const page = read('../src/app/ops/marketplace/page.jsx');
  assert.match(page, /rpc\('sos_ops_marketplace_live'/);
  assert.match(page, /sos_ops_set_hero_standby/);
  assert.match(read('../src/components/SOSOperationsCommand.jsx'), /href="\/ops\/marketplace"/);
});

test('dispatch is sequential: one offer at a time, closest first, 2 minutes each, decline hands off instantly', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261215100000_sos_sequential_closest_first_two_minute_offers.sql', import.meta.url), 'utf8');
  assert.match(sql, /order by ranked_hero\.distance_miles asc, ranked_hero\.match_score desc\n    limit 1/);
  assert.match(sql, /sos_offer_mission_to_hero\(p_mission_id,v_candidate\.hero_id,v_candidate\.eta_minutes,120,null\)/);
  assert.match(sql, /replace\(d, 'limit 3', 'limit 1'\)/);
  assert.match(sql, /c\.eta_minutes,120,null/);
  assert.match(sql, /perform private\.sos_dispatch_one_mission\(v_mission_id\)/);
});
