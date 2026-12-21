import {createClient} from 'npm:@supabase/supabase-js@2.119.2';
import {parseRequest} from '../_shared/sos-email.mjs';
const origins = new Set(['capacitor://localhost','https://superherosonstandby.com','https://www.superherosonstandby.com','https://sosatl.com','https://www.sosatl.com']);
const preview=Deno.env.get('SOS_EMAIL_PREVIEW_ORIGIN');if(preview)origins.add(preview);
const sbUrl=Deno.env.get('SUPABASE_URL')!, service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db=createClient(sbUrl,service,{auth:{persistSession:false,autoRefreshToken:false}});
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
async function ipHash(req:Request){
  const ip=(req.headers.get('x-forwarded-for')||req.headers.get('x-real-ip')||'unknown').split(',')[0].trim().slice(0,128);
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(service),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(ip))));
}
Deno.serve(async req=>{
  const origin=req.headers.get('origin')||'';
  const allowed=origins.has(origin);
  const headers:Record<string,string>={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
  if(allowed)Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST,OPTIONS','Access-Control-Allow-Headers':'content-type,apikey','Access-Control-Max-Age':'600'});
  const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
  if(!allowed)return reply(403,{error:'origin_not_allowed'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply(405,{error:'method_not_allowed'});
  try{
    if(!req.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'format'});
    // Bound the stream before JSON decoding (Content-Length alone is not authoritative).
    const reader=req.body?.getReader();if(!reader)return reply(400,{error:'invalid_request'});
    let size=0;const pieces:Uint8Array[]=[];
    while(true){const v=await reader.read();if(v.done)break;size+=v.value.length;if(size>4096){await reader.cancel();return reply(413,{error:'request_too_large'});}pieces.push(v.value);}
    const merged=new Uint8Array(size);let offset=0;for(const part of pieces){merged.set(part,offset);offset+=part.length;}
    let input;try{input=parseRequest(JSON.parse(new TextDecoder().decode(merged)));}catch{return reply(400,{error:'invalid_request'});}
    const {data,error}=await db.rpc('sos_email_capture_v1',{p_email:input.email,p_intent:input.intent,p_source:input.source,p_campaign:input.campaign,p_placement:input.placement,p_marketing_opt_in:input.marketing_opt_in,p_ip_hash:await ipHash(req)});
    if(error)return reply(503,{error:'temporarily_unavailable'});
    if(data==='disabled')return reply(503,{error:'email_not_available'});
    if(data==='rate_limited')return reply(429,{error:'please_try_later'});
    // Identical response for known/unknown recipients and duplicate/suppressed requests.
    if(data!=='recorded'&&data!=='duplicate')return reply(503,{error:'temporarily_unavailable'});
    return reply(202,{status:'request_received'});
  }catch{return reply(503,{error:'temporarily_unavailable'});}
});
