// S.O.S. sign-in with Google, Apple, Facebook, or a phone number (text code).
// Each option only shows once it is switched on in S.O.S. sign-in settings, so nothing breaks
// before a provider is set up. Social accounts land on the side (CIVILLIAN or Hero) they
// started from, and get an S.O.S. account on first sign-in.

const SB='https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK='sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';
const RETURN_KEY='sos_social_return';

export const SOCIAL_PROVIDERS=[
 {id:'google',label:'Continue with Google'},
 {id:'apple',label:'Continue with Apple'},
 {id:'facebook',label:'Continue with Facebook'},
];

let settingsPromise=null;
export function signInOptions(){
 if(!settingsPromise){
  settingsPromise=fetch(`${SB}/auth/v1/settings`,{headers:{apikey:SK,Accept:'application/json'},cache:'no-store'})
   .then(r=>r.ok?r.json():null)
   .then(d=>{const e=d?.external||{};return{google:e.google===true,apple:e.apple===true,facebook:e.facebook===true,phone:e.phone===true}})
   .catch(()=>({google:false,apple:false,facebook:false,phone:false}));
 }
 return settingsPromise;
}

function decodeClaims(token){
 try{const part=String(token).split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(part.padEnd(part.length+(4-part.length%4)%4,'=')))))}catch{return null}
}

function sessionFrom(access_token,extra={}){
 const claims=decodeClaims(access_token);
 if(!access_token||!claims?.sub)return null;
 return{access_token,refresh_token:extra.refresh_token||null,token_type:extra.token_type||'bearer',
  expires_in:Number(extra.expires_in||3600),expires_at:Number(extra.expires_at||0)||Math.floor(Date.now()/1000)+Number(extra.expires_in||3600),
  user:extra.user||{id:claims.sub,email:claims.email||null,phone:claims.phone||null,app_metadata:claims.app_metadata||{},user_metadata:claims.user_metadata||{}}};
}

// Send the person to Google / Apple / Facebook. They come back to this same page.
// `side` is saved on the session when they return (e.g. 'civilian' or 'hero').
export function startSocialSignIn(provider,side=null){
 try{sessionStorage.setItem(RETURN_KEY,JSON.stringify({side,at:Date.now()}))}catch{}
 const target=new URL(`${SB}/auth/v1/authorize`);
 target.searchParams.set('provider',provider);
 target.searchParams.set('redirect_to',`${window.location.origin}${window.location.pathname}`);
 window.location.assign(target.toString());
}

// Read a Google / Apple / Facebook return from the page address. Saves the session under
// `storageKey` (with the side it started from) and returns it, or null when this isn't a return.
export function takeSocialReturn(storageKey='sos_session'){
 if(typeof window==='undefined')return null;
 const hash=window.location.hash||'';
 if(!hash.includes('access_token='))return null;
 const p=new URLSearchParams(hash.slice(1));
 try{window.history.replaceState(null,'',window.location.pathname+window.location.search)}catch{}
 const session=sessionFrom(p.get('access_token'),{refresh_token:p.get('refresh_token'),token_type:p.get('token_type'),expires_in:p.get('expires_in'),expires_at:p.get('expires_at')});
 if(!session)return null;
 let side=null;try{side=JSON.parse(sessionStorage.getItem(RETURN_KEY)||'null')?.side||null;sessionStorage.removeItem(RETURN_KEY)}catch{}
 const saved=side?{...session,portal:side}:session;
 try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{}
 return saved;
}

const auth=async(path,body)=>{
 const r=await fetch(`${SB}/auth/v1/${path}`,{method:'POST',headers:{apikey:SK,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(d.msg||d.error_description||d.message||'Sign-in did not go through. Try again.');
 return d;
};

// US numbers typed any common way become +1XXXXXXXXXX.
export function normalizePhone(value){
 const digits=String(value||'').replace(/\D/g,'');
 if(digits.length===10)return`+1${digits}`;
 if(digits.length===11&&digits.startsWith('1'))return`+${digits}`;
 if(String(value||'').trim().startsWith('+')&&digits.length>=8&&digits.length<=15)return`+${digits}`;
 return null;
}

export async function sendPhoneCode(phone){
 const number=normalizePhone(phone);
 if(!number)throw new Error('Enter a 10-digit phone number.');
 await auth('otp',{phone:number,create_user:true,data:{app:'sos'}});
 return number;
}

export async function verifyPhoneCode(phone,code){
 const number=normalizePhone(phone);const token=String(code||'').replace(/\D/g,'');
 if(!number)throw new Error('Enter a 10-digit phone number.');
 if(token.length<6)throw new Error('Enter the 6-digit code from the text.');
 const d=await auth('verify',{type:'sms',phone:number,token});
 return sessionFrom(d.access_token,d);
}

// Make sure the signed-in person has an S.O.S. account (first social or phone sign-in).
export async function ensureSosAccount(accessToken){
 const r=await fetch(`${SB}/rest/v1/rpc/sos_social_account_ready`,{method:'POST',headers:{apikey:SK,Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json'},body:'{}'});
 if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.message||'Your S.O.S. account could not be set up. Try again.')}
 return r.json();
}
