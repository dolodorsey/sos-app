import test from 'node:test';
import assert from 'node:assert/strict';
import {signupSourceMetadata} from '../src/lib/sos-social-tracking.mjs';
const code='s-o-s-764fda07c3ea6450';
const now=300000000;
test('accepts a current S.O.S. code and never includes other brand codes',()=>{
 assert.deepEqual(signupSourceMetadata('?khg_track='+code,null,now),{sos_social_tracking_code:code});
 assert.deepEqual(signupSourceMetadata('?khg_track=other-brand-764fda07c3ea6450',null,now),{});
});
test('uses only bounded same-session fallback; invalid incoming values do not reuse old code',()=>{
 const raw=JSON.stringify({code,at:now-1000});
 assert.deepEqual(signupSourceMetadata('',raw,now),{sos_social_tracking_code:code});
 assert.deepEqual(signupSourceMetadata('?khg_track=bad',raw,now),{});
 assert.deepEqual(signupSourceMetadata('',JSON.stringify({code,at:now-86400001}),now),{});
 assert.deepEqual(signupSourceMetadata('',JSON.stringify({code,at:now+1}),now),{});
 assert.deepEqual(signupSourceMetadata('',null,now),{});
});

test('acquisition code survives the same-session sign-up metadata flow',()=>{
 const code='sos-email-civilian-qr-parking_flyer';
 assert.deepEqual(signupSourceMetadata('?khg_track='+code,null,now),{sos_social_tracking_code:code});
 assert.deepEqual(signupSourceMetadata('',JSON.stringify({code,at:now-100}),now),{sos_social_tracking_code:code});
 assert.deepEqual(signupSourceMetadata('?khg_track=sos-email-other-qr-parking_flyer',null,now),{});
});
