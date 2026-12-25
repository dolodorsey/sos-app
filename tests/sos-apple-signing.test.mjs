import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('S.O.S. Apple entitlement is scoped to Sign in with Apple',()=>{
 const e=read('ios/App/App/App.entitlements');
 assert.match(e,/<key>com\.apple\.developer\.applesignin<\/key>\s*<array>\s*<string>Default<\/string>\s*<\/array>/);
 assert.equal((e.match(/<key>/g)||[]).length,1);
});
test('both native build configurations sign with S.O.S. entitlement and retain automatic signing',()=>{
 const p=read('ios/App/App.xcodeproj/project.pbxproj');
 assert.equal((p.match(/CODE_SIGN_ENTITLEMENTS = App\/App\.entitlements;/g)||[]).length,2);
 assert.equal((p.match(/CODE_SIGN_STYLE = Automatic;/g)||[]).length,2);
 assert.equal((p.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.superherosonstandby\.app;/g)||[]).length,2);
 assert.match(p,/com\.apple\.SignInWithApple = \{\s*enabled = 1;/);
 assert.match(p,/lastKnownFileType = text\.plist\.entitlements; path = App\.entitlements;/);
});
