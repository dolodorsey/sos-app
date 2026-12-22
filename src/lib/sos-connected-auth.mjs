export const PROVIDERS = ['apple','google','facebook'];
export const STORAGE_KEY = 'sos-connected-auth-v1';
export const CONTEXT_KEY = 'sos-connected-context-v1';
export const BASE = 'https://cxdqkjvtpilvouwtbgdy.supabase.co';
export const PUBLIC_ORIGINS = new Set(['https://sosatl.com','https://www.sosatl.com','https://superherosonstandby.com','https://www.superherosonstandby.com']);
export function callbackUrl(origin, previewOrigin='') {
  if(!PUBLIC_ORIGINS.has(origin) && !(previewOrigin && origin===previewOrigin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin))) throw Error('This origin is not approved for connected sign-in.');
  return `${origin}/auth/connected/callback/`;
}
export function readyProviders(settings) {
  return Object.fromEntries([...PROVIDERS,'phone'].map(p=>[p,settings?.external?.[p]===true]));
}
export function cleanPhone(value) {
  const s=String(value||'').trim().replace(/[\s().-]/g,'');
  if(!/^\+[1-9]\d{7,14}$/.test(s))throw Error('Enter your phone number with country code, e.g. +1.');
  return s;
}
export function portalPath(portal){return portal==='hero'?'/hero/':'/app/';}
export const sessionForPortal=(session,portal)=>{
  if(!session?.access_token||!session?.refresh_token||!session?.user?.id)throw Error('A valid sign-in session was not returned.');
  const {access_token,refresh_token,expires_in,expires_at,token_type,user}=session;
  return {access_token,refresh_token,expires_in,expires_at,token_type,user:{id:user.id,email:user.email,phone:user.phone},portal:portal==='hero'?'hero':'civilian'};
};
export function validateContext(raw,now=Date.now()){
  let c;try{c=JSON.parse(raw||'null')}catch{}
  if(!c||!['signin','signup','link'].includes(c.intent)||!PROVIDERS.includes(c.provider)||!['civilian','hero'].includes(c.portal)||!Number.isFinite(c.startedAt)||now-c.startedAt>600000||c.startedAt>now+10000||(c.intent==='link'&&!c.userId))throw Error('The connection expired. Return to S.O.S. and try again.');
  return c;
}
// Only the server-returned Auth user is accepted here. Client profile metadata is not proof.
export function requireVerifiedUser(user,{provider,expectedPhone}={}){
  if(!user?.id||user.is_anonymous===true)throw Error('A verified S.O.S. account is required.');
  const emailVerified=Boolean(user.email&&user.email_confirmed_at);
  const phoneVerified=Boolean(user.phone&&user.phone_confirmed_at);
  if(!emailVerified&&!phoneVerified)throw Error('Verify your email or phone before entering S.O.S.');
  if(provider&&PROVIDERS.includes(provider)&&!user.identities?.some(i=>i.provider===provider))throw Error('The expected provider identity was not verified.');
  if(provider==='phone'&&(!phoneVerified||!expectedPhone||user.phone.replace(/[^0-9]/g,'')!==cleanPhone(expectedPhone).replace(/[^0-9]/g,'')))throw Error('The verified phone does not match the requested number.');
  return user;
}
export function verifySameAccount(expected,user){if(!expected||!user?.id||expected!==user.id)throw Error('The signed-in account changed. Sign in again before connecting accounts.');return user;}
export function canUnlink(provider,identities,passwordReauthenticated){return passwordReauthenticated===true&&PROVIDERS.includes(provider)&&identities.some(i=>i.provider===provider)&&identities.some(i=>i.provider==='email');}
export async function requireProfile(client,user,portal,allowCreate=false){
  const {data,error}=await client.from('sos_users').select('id,role,status,deleted_at').eq('auth_id',user.id).maybeSingle();
  if(error)throw Error('Could not verify S.O.S. account access.');
  if(data){if(portal==='hero'&&data.role!=='hero')throw Error('This account is not an approved Hero. Use the qualified Hero claim process.');if(data.deleted_at||data.status!=='active')throw Error('This account is not active. Contact S.O.S. support.');return data;}
  if(allowCreate&&portal==='civilian'){
    const {data:created,error:failure}=await client.rpc('sos_provision_connected_civilian');
    if(failure||!created)throw Error('This account needs to be linked or provisioned by S.O.S. support.');
    return created;
  }
  throw Error('No existing S.O.S. profile is linked. Use your original account or contact support.');
}
