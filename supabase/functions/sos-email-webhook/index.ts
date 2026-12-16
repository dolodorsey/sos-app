import {createClient} from 'npm:@supabase/supabase-js@2.119.2';
import {constantTimeEqual} from '../_shared/sos-email.mjs';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
const allowed=new Set(['email.sent','email.delivered','email.delivery_delayed','email.bounced','email.complained','email.failed','email.suppressed']);
Deno.serve(async req=>{
  if(req.method!=='POST')return new Response(null,{status:405});
  const secret=Deno.env.get('RESEND_WEBHOOK_SECRET');
  const id=req.headers.get('svix-id')||'',timestamp=req.headers.get('svix-timestamp')||'',sig=req.headers.get('svix-signature')||'';
  if(!secret?.startsWith('whsec_')||!id||!/^\d+$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300)return new Response(null,{status:401});
  const raw=await req.text();if(raw.length>65536)return new Response(null,{status:413});
  try{
    const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(secret.slice(6)),c=>c.charCodeAt(0)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const signed=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(id+'.'+timestamp+'.'+raw));
    const expected=btoa(String.fromCharCode(...new Uint8Array(signed)));
    if(!sig.split(' ').some(s=>s.startsWith('v1,')&&constantTimeEqual(s.slice(3),expected)))return new Response(null,{status:401});
    const event=JSON.parse(raw);
    if(!allowed.has(event.type))return new Response(null,{status:204});
    if(typeof event.data?.email_id!=='string')return new Response(null,{status:400});
    // All provider events are verified before data reaches the database. No raw recipient data is retained.
    const {data,error}=await db.rpc('sos_email_event_v1',{p_event_id:id,p_provider_id:event.data.email_id,p_event_type:event.type});
    if(error||data===false)return new Response(null,{status:503});
    return new Response(null,{status:204});
  }catch{return new Response(null,{status:400});}
});
