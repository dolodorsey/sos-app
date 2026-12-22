'use client';

// "Continue with Google" for the S.O.S. admin pages (/ops, /ops/marketplace, /ops/heroes, /ops/network).
// The button only shows once Google is switched on in S.O.S. sign-in settings. Google brings the person
// back to the same admin page; takeGoogleReturn() turns that return into the shared admin session
// (sos_ops_session). Admin access is still decided by the server: a Google account only gets in if its
// email is an active S.O.S. admin or the owner.

import {useEffect,useState} from 'react';

const SB='https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK='sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';
const KEY='sos_ops_session';

function decodeClaims(token){
 try{const part=String(token).split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(decodeURIComponent(escape(atob(part.padEnd(part.length+(4-part.length%4)%4,'=')))))}catch{return null}
}

// Run first thing in each admin page's restore step. Returns true when a Google sign-in was just saved.
export function takeGoogleReturn(){
 if(typeof window==='undefined')return false;
 const hash=window.location.hash||'';
 if(!hash.includes('access_token='))return false;
 const p=new URLSearchParams(hash.slice(1));
 const access_token=p.get('access_token');const claims=decodeClaims(access_token);
 try{window.history.replaceState(null,'',window.location.pathname+window.location.search)}catch{}
 if(!access_token||!claims?.sub)return false;
 const session={access_token,refresh_token:p.get('refresh_token')||null,token_type:p.get('token_type')||'bearer',
  expires_in:Number(p.get('expires_in')||3600),expires_at:Number(p.get('expires_at')||0)||undefined,
  user:{id:claims.sub,email:claims.email||null,app_metadata:claims.app_metadata||{},user_metadata:claims.user_metadata||{}}};
 try{localStorage.setItem(KEY,JSON.stringify(session))}catch{}
 return true;
}

export function startGoogleSignIn(){
 const target=new URL(`${SB}/auth/v1/authorize`);
 target.searchParams.set('provider','google');
 target.searchParams.set('redirect_to',`${window.location.origin}${window.location.pathname}`);
 window.location.assign(target.toString());
}

export default function OpsGoogleSignIn({disabled=false}){
 const[ready,setReady]=useState(false);
 useEffect(()=>{let on=true;fetch(`${SB}/auth/v1/settings`,{headers:{apikey:SK,Accept:'application/json'},cache:'no-store'})
  .then(r=>r.ok?r.json():null).then(d=>{if(on)setReady(d?.external?.google===true)}).catch(()=>{});return()=>{on=false}},[]);
 if(!ready)return null;
 return <>
  <button type="button" disabled={disabled} onClick={startGoogleSignIn} data-ops-google
   style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:'13px 14px',margin:'4px 0 10px',
    background:'#fff',color:'#111',border:'1px solid rgba(255,255,255,.25)',borderRadius:12,fontWeight:700,fontSize:15,cursor:'pointer'}}>
   <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
   Continue with Google
  </button>
  <div style={{textAlign:'center',fontSize:12,opacity:.6,margin:'0 0 10px'}}>or sign in with email</div>
 </>;
}
