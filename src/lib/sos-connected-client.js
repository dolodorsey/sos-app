import {createClient} from '@supabase/supabase-js';
import {BASE,STORAGE_KEY,CONTEXT_KEY,callbackUrl,readyProviders,sessionForPortal,verifySameAccount,requireProfile,requireVerifiedUser} from './sos-connected-auth.mjs';
const KEY=process.env.NEXT_PUBLIC_SOS_SUPABASE_PUBLISHABLE_KEY||'';
const hasPublicKey=()=>/^sb_publishable_[A-Za-z0-9_-]+$/.test(KEY);
export const stagedAuth=process.env.NEXT_PUBLIC_SOS_CONNECTED_AUTH==='true';
export const stagedSignup=process.env.NEXT_PUBLIC_SOS_CONNECTED_SIGNUP==='true';
export const stagedLink=process.env.NEXT_PUBLIC_SOS_CONNECTED_LINKING==='true';
export const isNative=()=>typeof window!=='undefined'&&Boolean(window.Capacitor?.isNativePlatform?.());
let client;
export function connectedClient(){
 if(!hasPublicKey())throw Error('Connected account configuration is unavailable.');
 if(!client)client=createClient(BASE,KEY,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,storage:window.sessionStorage,storageKey:STORAGE_KEY,autoRefreshToken:false}});
 return client;
}
export function getCurrent(){try{return JSON.parse(localStorage.getItem('sos_session')||'null')}catch{return null}}
export function clearConnected(){for(const key of [STORAGE_KEY,`${STORAGE_KEY}-code-verifier`,CONTEXT_KEY])sessionStorage.removeItem(key);}
export async function readReadiness(){if(!stagedAuth||isNative()||!hasPublicKey())return readyProviders(null); try{callbackUrl(window.location.origin,process.env.NEXT_PUBLIC_SOS_CONNECTED_PREVIEW_ORIGIN);const r=await fetch(`${BASE}/auth/v1/settings`,{headers:{apikey:KEY,Accept:'application/json'},cache:'no-store'});return readyProviders(r.ok?await r.json():null);}catch{return readyProviders(null)}}
export async function startOAuth(provider,portal,intent,userId){
 if(!stagedAuth||isNative()||!(await readReadiness())[provider])throw Error('This sign-in method is not ready.');
 if(intent==='signup'&&(!stagedSignup||portal!=='civilian'))throw Error('Connected signup is not enabled.');
 if(intent==='link'&&(!stagedLink||getCurrent()?.user?.id!==userId))throw Error('Reauthenticate first.');
 if(intent!=='link'){if(getCurrent()?.access_token)throw Error('Sign out before switching accounts.');clearConnected();}
 const redirectTo=callbackUrl(window.location.origin,process.env.NEXT_PUBLIC_SOS_CONNECTED_PREVIEW_ORIGIN);
 sessionStorage.setItem(CONTEXT_KEY,JSON.stringify({provider,portal,intent,userId,startedAt:Date.now()}));
 const auth=connectedClient().auth;
 const result=intent==='link'?await auth.linkIdentity({provider,options:{redirectTo,skipBrowserRedirect:true}}):await auth.signInWithOAuth({provider,options:{redirectTo,skipBrowserRedirect:true}});
 if(result.error||!result.data?.url){clearConnected();throw Error('Could not start the verified provider connection.');}
 const url=new URL(result.data.url); if(url.origin!==BASE||!url.pathname.startsWith('/auth/v1/')){clearConnected();throw Error('Unexpected authorization destination.');} window.location.assign(url.href);
}
export async function finishSession(session,portal,{expectedUser,signup=false,provider,expectedPhone}={}){
 const auth=connectedClient().auth;const {data,error}=await auth.getUser(session.access_token);
 if(error||!data?.user)throw Error('The sign-in could not be verified.');
 const user=requireVerifiedUser(data.user,{provider,expectedPhone});
 if(expectedUser)verifySameAccount(expectedUser,user);
 const existing=getCurrent();if(existing?.user?.id&&existing.user.id!==user.id)throw Error('The current account changed. Sign out and try again.');
 await requireProfile(connectedClient(),user,portal,signup&&stagedSignup);
 const next=sessionForPortal({...session,user},portal);
 localStorage.setItem('sos_session',JSON.stringify(next));clearConnected();return next;
}
export async function reauthenticate(password,portal){
 if(!stagedAuth||!stagedLink||isNative())throw Error('Connected account changes are not enabled.');
 callbackUrl(window.location.origin,process.env.NEXT_PUBLIC_SOS_CONNECTED_PREVIEW_ORIGIN);
 const old=getCurrent();if(!old?.user?.email||!old?.user?.id||!password)throw Error('Sign in again with your existing email/password before changing connections.');
 clearConnected(); const auth=connectedClient().auth;const {data,error}=await auth.signInWithPassword({email:old.user.email,password});
 if(error||!data?.session)throw Error('Reauthentication failed.');
 requireVerifiedUser(data.user);verifySameAccount(old.user.id,data.user);verifySameAccount(old.user.id,getCurrent()?.user);
 await requireProfile(connectedClient(),data.user,portal);
 // Keep the SDK session through this short mutation, but avoid storing provider tokens.
 localStorage.setItem('sos_session',JSON.stringify(sessionForPortal(data.session,portal)));
 return data.user;
}
