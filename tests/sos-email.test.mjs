import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {intents,templates,parseRequest,renderEmail,safeProviderResult,constantTimeEqual,cleanTag,SITE} from '../supabase/functions/_shared/sos-email.mjs';
test('five distinct conversion options and fixed canonical destination URLs',()=>{
 assert.equal(Object.keys(intents).length,5);
 for(const [intent,v] of Object.entries(intents)){
   assert.equal(v.template,'get_'+intent);assert.ok(v.path.startsWith('/'));assert.ok(templates[v.template]);
   const email=renderEmail(v.template);assert.ok(email.html.includes(SITE+v.path));assert.ok(email.text.includes(SITE+v.path));
 }
});
test('consent is explicit, marketing is separate and source fields are allowlisted',()=>{
 const p=parseRequest({email:' Test@Example.COM ',intent:'download',requested:true,source:'IG_Story',campaign:'ATL_01',placement:'QR-001'});
 assert.equal(p.email,'test@example.com');assert.equal(p.marketing_opt_in,false);assert.equal(p.source,'ig_story');assert.equal(p.placement,'qr-001');
 assert.equal(cleanTag('https://evil.example/?email=a@b.com'),'');
 assert.equal(parseRequest({email:'test@example.com',intent:'partner',requested:true,marketing_opt_in:'true'}).marketing_opt_in,false);
});
test('reject malformed payload, arbitrary template and honeypot',()=>{
 for(const payload of [null,[],{email:'a@b.com',intent:'toString',requested:true},{email:'bad',intent:'download',requested:true},{email:'a@b.com\r\nBcc:bad@example.com',intent:'download',requested:true},{email:'a@b.com',intent:'download',requested:false},{email:'a@b.com',intent:'team',requested:true,honey:'bot'}])assert.throws(()=>parseRequest(payload));
});
test('all transactional templates render branded, explicit non-emergency and safe links',()=>{
 for(const [key,v] of Object.entries(templates)){
  if(v.kind==='marketing'){assert.throws(()=>renderEmail(key),/marketing_route_disabled/);continue;}
  const rendered=renderEmail(key);assert.ok(rendered.html.includes('SUPERHEROS ON STANDBY'));assert.ok(rendered.html.includes('call 911'));assert.ok(rendered.subject);assert.ok(rendered.text.includes(SITE));
  assert.ok(!rendered.html.includes('{{'));assert.ok(!rendered.html.includes('script>'));
 }
 assert.throws(()=>renderEmail('__proto__'));
});
test('provider acceptance requires a real ID; status is not delivered',()=>{
 assert.deepEqual(safeProviderResult(200,{id:'abcdef123-123'}),{state:'accepted',provider_id:'abcdef123-123'});
 assert.equal(safeProviderResult(200,{}).state,'retry');assert.equal(safeProviderResult(429,{}).state,'retry');
 assert.equal(safeProviderResult(503,{}).state,'retry');assert.equal(safeProviderResult(401,{}).state,'failed');
});
test('server token comparison rejects missing and nonmatching values',()=>{assert.equal(constantTimeEqual('token','token'),true);assert.equal(constantTimeEqual('token','tokenX'),false);assert.equal(constantTimeEqual(null,'secret'),false)});
test('migration is default-off, no marketing enqueue, no anon table/RPC access',()=>{
 const sql=fs.readFileSync(new URL('../supabase/migrations/20261216091000_sos_email_automation_v1.sql',import.meta.url),'utf8');
 assert.match(sql,/intake_enabled boolean not null default false/);assert.match(sql,/app_events_enabled boolean not null default false/);assert.match(sql,/send_enabled boolean not null default false/);
 assert.match(sql,/revoke all on public\.sos_email_runtime_v1[\s\S]*from public,anon,authenticated/);
 assert.doesNotMatch(sql,/grant execute[^;]*to anon/i);
 for(const key of ['mission_requested','application_received','payment_captured','refund_update','civilian_welcome'])assert.ok(sql.includes("'"+key+"'")&&templates[key]);
 assert.match(sql,/skip locked/i);assert.match(sql,/hashtextextended/);
});

test('signed webhook validates exact raw payload, freshness and routing',async()=>{
 const {createHmac}=await import('node:crypto');
 const {verifyProviderSignature,isSOSProviderEvent,EMAIL_FLOW_TAG}=await import('../supabase/functions/_shared/sos-email.mjs');
 const bytes=Buffer.from('synthetic-test-key-not-a-credential-123');
 const secret='whsec_'+bytes.toString('base64'),id='msg_test_001',ts='1797410000';
 const event={type:'email.delivered',data:{email_id:'abc123456',from:'SOS <info@sosatl.com>',tags:{brand:'sos',flow:EMAIL_FLOW_TAG}}};
 const raw=JSON.stringify(event),signature='v1,'+createHmac('sha256',bytes).update(id+'.'+ts+'.'+raw).digest('base64');
 assert.equal(await verifyProviderSignature(secret,id,ts,signature,raw,Number(ts)),true);
 assert.equal(await verifyProviderSignature(secret,id,ts,signature,raw+' ',Number(ts)),false);
 assert.equal(await verifyProviderSignature(secret,id,ts,signature,raw,Number(ts)+301),false);
 assert.equal(isSOSProviderEvent(event),true);
 assert.equal(isSOSProviderEvent({...event,data:{...event.data,from:'Other <a@other.example>'}}),false);
 assert.equal(isSOSProviderEvent({...event,data:{...event.data,tags:{brand:'sos'}}}),false);
});
test('webhook body is byte-bounded before JSON parsing',async()=>{
 const {boundedRawBody}=await import('../supabase/functions/_shared/sos-email.mjs');
 assert.equal(await boundedRawBody(new Request('https://example.invalid',{method:'POST',body:'abc'}),3),'abc');
 await assert.rejects(()=>boundedRawBody(new Request('https://example.invalid',{method:'POST',body:'abcd'}),3),/body_limit/);
 await assert.rejects(()=>boundedRawBody(new Request('https://example.invalid',{method:'POST',body:'😀😀'}),7),/body_limit/);
});
