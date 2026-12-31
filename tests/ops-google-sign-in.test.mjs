import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const comp=read('src/components/OpsGoogleSignIn.jsx')+read('src/components/SocialSignIn.jsx')+read('src/lib/sosSocialAuth.js');
const pages=['src/app/ops/marketplace/page.jsx','src/app/ops/heroes/page.jsx','src/components/SOSOperationsCommand.jsx','src/components/SOSNetworkCommand.jsx'];

test('Google button only shows when Google sign-in is switched on', ()=>{
  assert.match(comp,/google:e\.google===true/);
  assert.match(comp,/if\(!providers\.length&&!phoneOn\)return null/);
});

test('Google returns to the same admin page and saves the shared admin session', ()=>{
  assert.match(comp,/searchParams\.set\('provider',provider\)/);
  assert.match(comp,/redirect_to',`\$\{window\.location\.origin\}\$\{window\.location\.pathname\}`/);
  assert.match(comp,/takeSocialReturn\('sos_ops_session'\)/);
  assert.match(comp,/history\.replaceState/);
});

for(const p of pages){
  test(`${p} offers Google and reads the Google return before restoring`, ()=>{
    const s=read(p);
    assert.match(s,/<OpsGoogleSignIn /);
    const take=s.indexOf('takeGoogleReturn()'), restore=s.indexOf("localStorage.getItem('sos_ops_session')");
    assert.ok(take>0 && (restore<0 || take<restore || s.includes('stored()')), 'Google return is read first');
  });
}
