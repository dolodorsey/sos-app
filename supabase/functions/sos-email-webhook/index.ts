import {createClient} from 'npm:@supabase/supabase-js@2.119.2';
import {boundedRawBody,isSOSProviderEvent,verifyProviderSignature} from '../_shared/sos-email.mjs';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
const allowed=new Set(['email.sent','email.delivered','email.delivery_delayed','email.bounced','email.complained','email.failed','email.suppressed']);
Deno.serve(async req=>{
  if(req.method!=='POST')return new Response(null,{status:405});
  const secret=Deno.env.get('RESEND_WEBHOOK_SECRET');
  const id=req.headers.get('svix-id')||'',timestamp=req.headers.get('svix-timestamp')||'',sig=req.headers.get('svix-signature')||'';
  if(!secret?.startsWith('whsec_')||!id||!/^\d{1,12}$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300)return new Response(null,{status:401});
  let raw:string;try{raw=await boundedRawBody(req);}catch(e){return new Response(null,{status:e instanceof Error&&e.message==='body_limit'?413:400});}
  if(!await verifyProviderSignature(secret,id,timestamp,sig,raw))return new Response(null,{status:401});
  let event;try{event=JSON.parse(raw);}catch{return new Response(null,{status:400});}
  // Never retain receipt metadata for other brands or unrelated S.O.S. sends.
  if(!allowed.has(event?.type)||!isSOSProviderEvent(event))return new Response(null,{status:200});
  if(typeof event.data?.email_id!=='string'||! /^[A-Za-z0-9-]{8,128}$/.test(event.data.email_id))return new Response(null,{status:400});
  // A signed, tagged event can arrive before the worker commits the provider ID.
  // Returning 503 requests provider retry; a missing ID must never be acknowledged as handled.
  try{
    const {data,error}=await db.rpc('sos_email_event_v1',{p_event_id:id,p_provider_id:event.data.email_id,p_event_type:event.type});
    return new Response(null,{status:error||data!==true?503:200});
  }catch{return new Response(null,{status:503});}
});
