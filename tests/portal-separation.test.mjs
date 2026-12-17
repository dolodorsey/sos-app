import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const customer = read('src/components/SOSCustomerMobilityApp.jsx');
const hero = read('src/components/SOSHeroMobilityApp.jsx');
const portal = read('src/lib/sosPortal.js');
const lock = read('src/components/SOSPortalLock.jsx');
const sql = read('supabase/migrations/20261216210000_sos_portal_separation_owner_admin.sql');
const ops = read('src/components/SOSOperationsCommand.jsx');
const team = read('src/components/SOSOpsTeamAccess.jsx');

test('each side stamps the session with the side it was signed in through', () => {
  assert.match(customer, /savePortalSession\(await request\('\/auth\/v1\/token\?grant_type=password'[^;]*CIVILIAN\)/);
  assert.match(hero, /savePortalSession\(await request\('\/auth\/v1\/token\?grant_type=password'[^;]*HERO\)/);
  assert.match(portal, /const next = \{ \.\.\.session, portal \}/);
});

test('a Superhero session never silently crosses into the CIVILLIAN app, and the reverse', () => {
  assert.doesNotMatch(customer, /location\.replace\('\/hero'\)/);
  assert.doesNotMatch(hero, /location\.replace\('\/app'\)/);
  assert.match(customer, /portalFor\(nextSession,user\.role\)!==CIVILIAN\)\{setLocked\(true\)/);
  assert.match(hero, /portalFor\(nextSession,u\.role\)!==HERO\)\{setLock\('civilian'\)/);
  assert.match(hero, /if\(u\.role!=='hero'\)\{setLock\('not_hero'\)/);
  assert.match(lock, /Sign out and sign in here/);
});

test('a locked session is kept, not wiped, so the person can go back to their own side', () => {
  assert.match(customer, /if\(user===LOCKED\)return;if\(!user\)\{localStorage\.removeItem\('sos_session'\)/);
});

test('older sessions without a side count as the side matching the account type', () => {
  assert.match(portal, /session\?\.portal \|\| \(role === 'hero' \? HERO : CIVILIAN\)/);
});

test('screens act on the signed-in side, not only the account type', () => {
  for (const f of ['SOSShareTrackingHost', 'SOSSettlementReviewHost', 'SOSMissionChatHost', 'SOSCustomerReceiptHost', 'SOSCustomerOperationsHost', 'SOSCustomerLiveHost', 'SOSCustomerCancellationHost', 'SOSHeroNoShowHost', 'SOSHeroIssueHost', 'SOSHeroCitizenTrustHost', 'SOSHeroAlertsHost']) {
    const src = read(`src/components/${f}.jsx`);
    assert.match(src, /actingRole\(u\.role\)/, f);
    assert.doesNotMatch(src, /[^(]u\.role\s*[!=]==/, f);
  }
});

test('a Superhero is never offered or assigned their own request', () => {
  assert.match(sql, /and not private\.sos_hero_owns_mission\(p_hero_id, p_citizen_id\)/);
  assert.match(sql, /create trigger sos_block_self_offer before insert on public\.sos_mission_offers/);
  assert.match(sql, /create trigger sos_block_self_assignment before insert or update of hero_id, citizen_id on public\.sos_missions/);
  assert.match(sql, /role in \('citizen','hero'\)/);
  assert.match(sql, /and h\.user_id <> v_citizen_id/);
});

test('admin levels: one owner, only the owner manages admins, owner cannot lock themselves out', () => {
  assert.match(sql, /marketplace_operators_one_owner .* where access_level='owner' and is_active/);
  assert.match(sql, /Only the S\.O\.S\. owner can change admin access/);
  assert.match(sql, /The owner cannot remove or lower their own access/);
  assert.match(sql, /'thekollectivehospitality' \|\| chr\(64\) \|\| 'gmail\.com','owner'/);
  assert.match(sql, /after insert or update of email_confirmed_at, email on auth\.users/);
  assert.match(sql, /revoke all on function public\.sos_ops_set_team_access\(text,text,boolean\) from public, anon/);
  assert.doesNotMatch(sql, /Linda1017/);
});

test('Operations Command shows Team access and only the owner gets the controls', () => {
  assert.match(ops, /<SOSOpsTeamAccess token=\{session\.access_token\}/);
  assert.match(team, /\{isOwner && <form/);
  assert.match(team, /Only the owner can add or remove admins/);
});
