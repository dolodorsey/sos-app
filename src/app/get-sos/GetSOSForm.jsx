'use client';
import {useEffect,useState} from 'react';
import styles from './GetSOS.module.css';
const API='https://cxdqkjvtpilvouwtbgdy.supabase.co/functions/v1/sos-email-intake';
const PUBLIC_KEY='sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';
const OPTIONS=[
 {id:'download',title:'Get the S.O.S. app',copy:'Send the smart app download link to your email.',path:'/download/'},
 {id:'civilian',title:'Register as a Civilian',copy:'Get the registration link before you need roadside assistance.',path:'/app/'},
 {id:'superhero',title:'Become a Superhero',copy:'Receive the secure roadside provider application link.',path:'/hero/apply/'},
 {id:'team',title:'Join our team',copy:'Receive the team inquiry link. This is not a job offer.',path:'/connect/'},
 {id:'partner',title:'Become a partner',copy:'Connect with S.O.S. about a business or community partnership.',path:'/connect/'}
];
const safeTag=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x)?x.toLowerCase():'';
export default function GetSOSForm(){
 const [intent,setIntent]=useState('download'),[email,setEmail]=useState(''),[requested,setRequested]=useState(false),[optin,setOptin]=useState(false),[honey,setHoney]=useState(''),[phase,setPhase]=useState('idle'),[message,setMessage]=useState('');
 const [tracking,setTracking]=useState({source:'direct',campaign:'general',placement:'unspecified'});
 useEffect(()=>{
   const p=new URLSearchParams(window.location.search),i=p.get('intent');
   if(OPTIONS.some(x=>x.id===i))setIntent(i);
   setTracking({source:safeTag(p.get('src')||p.get('utm_source'))||'direct',campaign:safeTag(p.get('campaign')||p.get('utm_campaign'))||'general',placement:safeTag(p.get('placement'))||'unspecified'});
 },[]);
 const choice=OPTIONS.find(x=>x.id===intent)||OPTIONS[0];
 async function submit(e){
   e.preventDefault();if(phase==='busy'||phase==='recorded'||!requested)return;
   setPhase('busy');setMessage('');
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
   try{
     const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',apikey:PUBLIC_KEY},body:JSON.stringify({email:email.trim(),intent,requested,marketing_opt_in:optin,honey,...tracking}),signal:ctl.signal});
     if(r.status===202){setPhase('recorded');setEmail('');setMessage('Request received. We will process it if eligible. You can continue directly below.');return;}
     setPhase('error');setMessage(r.status===429?'Too many recent requests. Please try later, or continue directly below.':'Email delivery is temporarily unavailable. Continue directly below.');
   }catch{setPhase('error');setMessage('Could not reach S.O.S. right now. Continue directly below.');}
   finally{clearTimeout(timer);}
 }
 function select(i){setIntent(i);setPhase('idle');setMessage('');}
 return <main className={styles.page}>
   <section className={styles.shell}>
     <header className={styles.header}>
       <a href="/" aria-label="S.O.S. home"><img className={styles.logo} src="/brand/sos-logo.webp" width="80" height="80" alt="S.O.S. Superheros On Standby"/></a>
       <div><div className={styles.brand}>SUPERHEROS ON STANDBY</div><p className={styles.location}>Atlanta · Roadside assistance</p></div>
     </header>
     <h1 className={styles.heading}>Get your S.O.S. link.</h1>
     <p className={styles.subtitle}>Choose what you need. We can email you the link, or you can continue directly.</p>
     <fieldset className={styles.options} aria-label="Choose your next step" disabled={phase==='busy'}>
       <legend>Choose your next step</legend>
       {OPTIONS.map(o=><label className={styles.option} data-selected={intent===o.id} key={o.id}><input type="radio" name="intent" value={o.id} checked={intent===o.id} onChange={()=>select(o.id)}/><span><strong>{o.title}</strong><small>{o.copy}</small></span></label>)}
     </fieldset>
     <form className={styles.form} onSubmit={submit}>
       <label htmlFor="sos-email">Email address</label>
       <input id="sos-email" className={styles.email} type="email" name="email" autoComplete="email" inputMode="email" maxLength={254} required value={email} disabled={phase==='busy'||phase==='recorded'} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
       <div className={styles.trap} aria-hidden="true"><label htmlFor="sos-website">Website</label><input id="sos-website" tabIndex={-1} autoComplete="off" value={honey} onChange={e=>setHoney(e.target.value)}/></div>
       <label className={styles.check}><input type="checkbox" checked={requested} disabled={phase==='busy'||phase==='recorded'} onChange={e=>setRequested(e.target.checked)} required/><span>This is my email address. Send me the S.O.S. link I selected.</span></label>
       <label className={styles.check}><input type="checkbox" checked={optin} disabled={phase==='busy'||phase==='recorded'} onChange={e=>setOptin(e.target.checked)}/><span>Optional: I'd like S.O.S. news and offers. I can unsubscribe anytime.</span></label>
       <button className={styles.send} disabled={phase==='busy'||phase==='recorded'||!requested} type="submit">{phase==='busy'?'Requesting link…':phase==='recorded'?'Request received':'Email me the link'}</button>
       <p className={styles.message} aria-live="polite" role={phase==='error'?'alert':'status'}>{message}</p>
       <a className={styles.direct} href={choice.path}>Continue without email</a>
     </form>
     <footer className={styles.footer}><a href="/privacy/">Privacy</a><span>S.O.S. is roadside assistance, not an emergency service. In an emergency, call 911.</span></footer>
   </section>
 </main>
}
