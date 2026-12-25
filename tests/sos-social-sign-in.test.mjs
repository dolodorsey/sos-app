import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const lib=read('src/lib/sosSocialAuth.js');
const ui=read('src/components/SocialSignIn.jsx');
const host=read('src/components/SOSAuthRedirectSessionHost.jsx');
const sql=read('supabase/migrations/20261222090000_sos_social_account_ready.sql');

test('Google, Apple, Facebook and phone each show only when switched on', ()=>{
  for(const k of ['google','apple','facebook','phone'])assert.match(lib,new RegExp(`${k}:e\\.${k}===true`));
  assert.match(ui,/SOCIAL_PROVIDERS\.filter\(p=>opts\[p\.id\]\)/);
  assert.match(ui,/if\(!providers\.length&&!phoneOn\)return null/);
});

test('buttons inside sign-in forms never submit the email form', ()=>{
  const tags=ui.match(/<button[^>]*>/g)||[];
  assert.ok(tags.length>=5);
  for(const t of tags)assert.match(t,/type="button"/);
  assert.match(ui,/e\.key==='Enter'\)\{e\.preventDefault\(\)/);
});

test('social return keeps the side it started from and gets an S.O.S. account', ()=>{
  assert.match(host,/sos_social_return/);
  assert.match(host,/ensureSosAccount\(accessToken\)/);
  assert.match(host,/portal:social\.side/);
  assert.match(host,/startsWith\('\/ops'\)\)\{localStorage\.setItem\('sos_ops_session'/);
});

test('phone numbers are normalized to +1 and codes are 6 digits', async()=>{
  assert.match(lib,/digits\.length===10\)return`\+1\$\{digits\}`/);
  assert.match(lib,/token\.length<6/);
});

test('account step only touches the caller and never changes an existing role', ()=>{
  assert.match(sql,/auth\.uid\(\)/);
  assert.match(sql,/if found then return/);
  assert.match(sql,/'citizen'/);
  assert.match(sql,/revoke all on function public\.sos_social_account_ready\(\) from public, anon/);
});

for(const [p,side] of [['src/components/SOSCustomerMobilityApp.jsx','CIVILIAN'],['src/components/SOSHeroMobilityApp.jsx','HERO']]){
  test(`${p} offers the sign-in options on the ${side} side`, ()=>{
    assert.match(read(p),new RegExp(`<SocialSignIn side=\\{${side}\\}`));
  });
}
