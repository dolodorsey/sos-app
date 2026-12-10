'use client';

import {useEffect,useState} from 'react';
import styles from './SOSAuthConfirmationGuard.module.css';
import{pendingReferral}from'./SOSRewardsHost';
import{isExistingAccount,sendSetPasswordLink,EXISTING_ACCOUNT_MESSAGE}from'../lib/sosAuthEmail';

const SB='https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK='sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';

export default function SOSAuthConfirmationGuard(){
 const[email,setEmail]=useState('');const[open,setOpen]=useState(false);const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[notice,setNotice]=useState('');const[existing,setExisting]=useState(false);
 useEffect(()=>{
  const handle=async event=>{
   const form=event.target?.closest?.('form');if(!form)return;
   const path=window.location.pathname;
   const isCustomer=form.classList.contains('sos2-auth-panel');
   const submit=[...form.querySelectorAll('button')].find(button=>button.type==='submit'||(!button.type&&/create|enter|sign/i.test(button.textContent||'')));
   const active=[...form.querySelectorAll('button')].find(button=>button.classList.contains('active'));
   const createMode=/create account|create citizen account|create hero account|create.*account/i.test(`${active?.textContent||''} ${submit?.textContent||''}`);
   const allowed=isCustomer||(path.startsWith('/hero/claim')&&createMode);
   if(!allowed||!createMode)return;
   event.preventDefault();event.stopPropagation();event.stopImmediatePropagation?.();if(busy)return;
   // The password box has a Show button that turns it into a plain text box, so find it by its
   // wrapper too, and never mistake it for the name box.
   const inputs=[...form.querySelectorAll('input')];const inPasswordField=input=>Boolean(input.closest('[data-password-field]'));
   const emailInput=inputs.find(input=>input.type==='email');const passwordInput=form.querySelector('[data-password-field] input')||inputs.find(input=>input.type==='password');
   const nameInput=inputs.find(input=>input.type!=='email'&&input.type!=='password'&&input.type!=='hidden'&&!inPasswordField(input));
   const nextEmail=(emailInput?.value||'').trim().toLowerCase(),password=passwordInput?.value||'',fullName=(nameInput?.value||'').trim();
   // Something missing: point at that box on the form. No account was made, so never show "Confirm your account".
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)||password.length<8){const bad=!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)?emailInput:passwordInput;if(bad){bad.setCustomValidity(bad===emailInput?'Enter a valid email.':'Use at least 8 characters.');bad.reportValidity();bad.focus();bad.addEventListener('input',()=>bad.setCustomValidity(''),{once:true})}return}
   setBusy(true);setError('');setNotice('');
   try{
    const redirect=`https://superherosonstandby.com${path.startsWith('/hero/claim')?'/hero/claim':'/app'}`;
    const r=await fetch(`${SB}/auth/v1/signup?redirect_to=${encodeURIComponent(redirect)}`,{method:'POST',headers:{apikey:SK,'Content-Type':'application/json'},body:JSON.stringify({email:nextEmail,password,data:{full_name:fullName||undefined,app:'sos',role:'citizen',ref:pendingReferral()}})});
    const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d?.msg||d?.error_description||d?.message||d?.error||'Account creation failed');setEmail(nextEmail);
    if(d.access_token){localStorage.setItem('sos_session',JSON.stringify(d));window.location.reload();return}
    // Email already has an account: Supabase sent nothing, so send a set-password link instead.
    if(isExistingAccount(d)){setExisting(true);await sendSetPasswordLink(nextEmail,path.startsWith('/hero')?'hero':'app');setNotice(EXISTING_ACCOUNT_MESSAGE);setOpen(true);return}
    setExisting(false);setNotice('Your S.O.S. account was created. Confirm the email we sent you before signing in. The live Auth configuration requires email confirmation.');setOpen(true);
   }catch(e){setError(e.message||'Account creation failed');setOpen(true)}finally{setBusy(false)}
  };
  document.addEventListener('submit',handle,true);return()=>document.removeEventListener('submit',handle,true)
 },[busy]);
 const resend=async()=>{if(!email||busy)return;setBusy(true);setError('');try{if(existing){await sendSetPasswordLink(email,window.location.pathname.startsWith('/hero')?'hero':'app');setNotice('Set-password link sent again. Open the newest email, choose your password, then sign in.');return}const redirect=`https://superherosonstandby.com${window.location.pathname.startsWith('/hero/claim')?'/hero/claim':'/app'}`;const r=await fetch(`${SB}/auth/v1/resend?redirect_to=${encodeURIComponent(redirect)}`,{method:'POST',headers:{apikey:SK,'Content-Type':'application/json'},body:JSON.stringify({type:'signup',email})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d?.msg||d?.error_description||d?.message||d?.error||'Confirmation email could not be resent');setNotice('Confirmation email resent. Confirm it, then return and sign in with the same email.')}catch(e){setError(e.message||'Confirmation email could not be resent')}finally{setBusy(false)}};
 const signIn=()=>{const form=[...document.querySelectorAll('form')].find(item=>item.classList.contains('sos2-auth-panel')||window.location.pathname.startsWith('/hero/claim'));const button=[...form?.querySelectorAll('button')||[]].find(item=>/sign in|enter hero/i.test(item.textContent||''));button?.click();setOpen(false)};
 if(!open)return null;
 return <div className={styles.backdrop}><section className={styles.card} role="dialog" aria-modal="true"><div className={styles.mark}>SOS</div><span>{existing?'ACCOUNT ALREADY EXISTS':'EMAIL CONFIRMATION REQUIRED'}</span><h2>{existing?'Set your password.':'Confirm your account.'}</h2><p>{notice||'S.O.S. requires email confirmation before the first sign-in.'}</p>{email&&<strong>{email}</strong>}{error&&<div className={styles.error}>{error}</div>}<button className={styles.primary} onClick={signIn}>{existing?'I set my password — sign in':'I confirmed — sign in'}</button>{email&&<button className={styles.secondary} disabled={busy} onClick={resend}>{busy?'Sending…':(existing?'Resend set-password link':'Resend confirmation email')}</button>}<small>Do not create a second account. Use this same email for Hero claim/activation if applicable.</small></section></div>;
}
