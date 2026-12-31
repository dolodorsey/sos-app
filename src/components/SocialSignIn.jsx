'use client';

// Sign-in buttons for Google, Apple, Facebook and phone number (text code).
// Each button shows only when that option is switched on in S.O.S. sign-in settings.
// Lives inside existing sign-in forms, so every button is type="button" and the phone
// boxes never submit the email form.

import {useEffect,useState} from 'react';
import {SOCIAL_PROVIDERS,signInOptions,startSocialSignIn,sendPhoneCode,verifyPhoneCode} from '../lib/sosSocialAuth';

const ICONS={
 google:<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>,
 apple:<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.4-.6 3.1-1.5z"/></svg>,
 facebook:<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>,
};
const LOOK={
 google:{background:'#fff',color:'#111',border:'1px solid rgba(0,0,0,.15)'},
 apple:{background:'#000',color:'#fff',border:'1px solid rgba(255,255,255,.35)'},
 facebook:{background:'#1877F2',color:'#fff',border:'1px solid #1877F2'},
};
const btn={width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:'13px 14px',margin:'0 0 9px',borderRadius:12,fontWeight:700,fontSize:15,cursor:'pointer',fontFamily:'inherit'};
const box={width:'100%',boxSizing:'border-box',padding:'12px 13px',borderRadius:12,border:'1px solid rgba(255,255,255,.22)',background:'rgba(255,255,255,.06)',color:'inherit',fontSize:16,fontFamily:'inherit',margin:'0 0 9px'};

export default function SocialSignIn({side=null,onPhoneSession=null,disabled=false,dividerText='or use email'}){
 const[opts,setOpts]=useState(null);
 const[phoneOpen,setPhoneOpen]=useState(false);const[phone,setPhone]=useState('');const[code,setCode]=useState('');
 const[sentTo,setSentTo]=useState('');const[busy,setBusy]=useState('');const[msg,setMsg]=useState('');
 useEffect(()=>{let on=true;signInOptions().then(o=>{if(on)setOpts(o)});return()=>{on=false}},[]);
 if(!opts)return null;
 const providers=SOCIAL_PROVIDERS.filter(p=>opts[p.id]);
 const phoneOn=opts.phone&&typeof onPhoneSession==='function';
 if(!providers.length&&!phoneOn)return null;
 const stopEnter=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();(sentTo?verify:send)()}};
 async function send(){if(busy)return;setBusy('send');setMsg('');try{const n=await sendPhoneCode(phone);setSentTo(n);setMsg('Code sent. Check your texts.')}catch(e){setMsg(e.message)}finally{setBusy('')}}
 async function verify(){if(busy)return;setBusy('verify');setMsg('');try{const s=await verifyPhoneCode(sentTo,code);await onPhoneSession(s)}catch(e){setMsg(e.message)}finally{setBusy('')}}
 return <div data-sos-social>
  {providers.map(p=><button key={p.id} type="button" data-provider={p.id} disabled={disabled||Boolean(busy)} onClick={()=>startSocialSignIn(p.id,side)} style={{...btn,...LOOK[p.id]}}>{ICONS[p.id]}{p.label}</button>)}
  {phoneOn&&!phoneOpen&&<button type="button" data-provider="phone" disabled={disabled} onClick={()=>{setPhoneOpen(true);setMsg('')}} style={{...btn,background:'transparent',color:'inherit',border:'1px solid rgba(255,255,255,.35)'}}>📱 Continue with phone number</button>}
  {phoneOn&&phoneOpen&&<div data-sos-phone style={{margin:'0 0 9px'}}>
   {!sentTo?<>
    <input aria-label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone number" value={phone} onChange={e=>setPhone(e.target.value)} onKeyDown={stopEnter} style={box}/>
    <button type="button" disabled={Boolean(busy)} onClick={send} style={{...btn,background:'#fff',color:'#111',border:'none'}}>{busy==='send'?'Sending…':'Text me a code'}</button>
   </>:<>
    <input aria-label="Code from the text" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={e=>setCode(e.target.value)} onKeyDown={stopEnter} style={box}/>
    <button type="button" disabled={Boolean(busy)} onClick={verify} style={{...btn,background:'#fff',color:'#111',border:'none'}}>{busy==='verify'?'Checking…':'Verify code'}</button>
    <button type="button" disabled={Boolean(busy)} onClick={()=>{setSentTo('');setCode('');setMsg('')}} style={{background:'none',border:'none',color:'inherit',opacity:.7,fontSize:13,cursor:'pointer',width:'100%',margin:'0 0 6px'}}>Use a different number</button>
   </>}
   {msg&&<div role="status" style={{fontSize:13,margin:'0 0 8px',opacity:.85}}>{msg}</div>}
  </div>}
  <div style={{display:'flex',alignItems:'center',gap:10,margin:'4px 0 12px',fontSize:11,fontWeight:800,letterSpacing:1.2,opacity:.6,textTransform:'uppercase'}}><span style={{height:1,flex:1,background:'currentColor',opacity:.3}}/>{dividerText}<span style={{height:1,flex:1,background:'currentColor',opacity:.3}}/></div>
 </div>;
}
