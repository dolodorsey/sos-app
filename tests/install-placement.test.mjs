import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AUTH_INSTALL_FORM_SELECTOR, isAuthEntryRoute, installButtonPlacement } from '../src/lib/sos-install-placement.mjs';

test('mobile auth entry routes normalize trailing slashes and static export paths', () => {
 for(const path of ['/app','/app/','/app/index.html','/hero','/hero/','/hero/index.html']) assert.equal(isAuthEntryRoute(path),true,path);
 for(const path of ['/','/hero/apply','/hero/claim','/download','/ops','/app/account','/login']) assert.equal(isAuthEntryRoute(path),false,path);
});
test('mobile login install action is inline, never floating or a form submit', () => {
 for(const path of ['/app/','/hero/']) {
  assert.equal(installButtonPlacement({path,mobile:true,hasAuthForm:true,sessionPresent:false}),'inline');
  assert.equal(installButtonPlacement({path,mobile:true,hasAuthForm:false,sessionPresent:false}),'pending');
 }
 const prompt=readFileSync(new URL('../src/components/SOSInstallAppPrompt.jsx',import.meta.url),'utf8');
 assert.equal(AUTH_INSTALL_FORM_SELECTOR,'form.sos2-auth-panel,form.shc-auth-card');
 assert.match(prompt,/type="button" data-sos-install-placement/);
 assert.match(prompt,/position:'static'/);
 assert.match(prompt,/createPortal\(button, authInstallTarget\)/);
 assert.match(prompt,/isAuthEntryRoute\(window.location.pathname\) && !signedIn\(\)\) return;/);
});
test('desktop and non-auth installation behavior is retained', () => {
 assert.equal(installButtonPlacement({path:'/app/',mobile:false,hasAuthForm:true,sessionPresent:false}),'floating');
 assert.equal(installButtonPlacement({path:'/hero/',mobile:true,hasAuthForm:false,sessionPresent:true}),'floating');
 assert.equal(installButtonPlacement({path:'/hero/apply/',mobile:true,hasAuthForm:false,sessionPresent:false}),'floating');
 assert.equal(installButtonPlacement({path:'/',mobile:true,hasAuthForm:false,sessionPresent:false}),'floating');
});
