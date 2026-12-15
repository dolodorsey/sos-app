'use client';

// S.O.S. admin: the live marketplace, both sides on one screen.
// Customer requests (closest Heroes get the offer first), Heroes on patrol,
// and every Hero who can take jobs, with a switch to put them on standby or
// take them off. Switching standby never messages the Hero.

import {useEffect,useMemo,useState} from 'react';
import styles from '../heroes/HeroOps.module.css';
import m from './Marketplace.module.css';
import PasswordInput from '../../../components/PasswordInput';

const SB='https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK='sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';
const headers=token=>({apikey:SK,Authorization:`Bearer ${token}`,'Content-Type':'application/json'});
const pretty=v=>String(v||'—').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
const SERVICE={tow:'Tow',fuel:'Gas',jump:'Jump',flat:'Flat Tire',lockout:'Lockout'};
const when=v=>v?new Date(v).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'—';

export default function MarketplaceOpsPage(){
 const[session,setSession]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const[live,setLive]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const[heroFilter,setHeroFilter]=useState('ready'),[showTest,setShowTest]=useState(false);

 const rpc=async(name,body={},token=session?.access_token)=>{
  const r=await fetch(`${SB}/rest/v1/rpc/${name}`,{method:'POST',headers:headers(token),body:JSON.stringify(body)});
  const d=await r.json().catch(()=>null);if(!r.ok)throw new Error(d?.message||d?.error||`${name} failed`);return d;
 };
 const load=async(token=session?.access_token)=>setLive(await rpc('sos_ops_marketplace_live',{},token));

 useEffect(()=>{try{const s=JSON.parse(localStorage.getItem('sos_ops_session'));if(s?.access_token){setSession(s);load(s.access_token).catch(()=>{try{localStorage.removeItem('sos_ops_session')}catch{};setSession(null)})}}catch{}},[]);
 useEffect(()=>{if(!session)return;const t=setInterval(()=>load().catch(()=>{}),15000);return()=>clearInterval(t)},[session?.access_token]);

 const login=async e=>{e.preventDefault();setBusy('login');setError('');
  try{
   const r=await fetch(`${SB}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:SK,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
   const d=await r.json();if(!r.ok)throw new Error(d.error_description||'Sign in failed');
   const ok=await rpc('marketplace_operator_check',{},d.access_token);if(ok!==true)throw new Error('This account is not an active S.O.S. operator.');
   try{localStorage.setItem('sos_ops_session',JSON.stringify(d))}catch{};setSession(d);await load(d.access_token);
  }catch(e){setError(e.message)}finally{setBusy('')}};

 const setStandby=async(h,on)=>{
  if(!on&&!confirm(`Take ${h.name} off standby? They stop getting jobs right away. No message is sent.`))return;
  setBusy(h.hero_id);setError('');setNotice('');
  try{await rpc('sos_ops_set_hero_standby',{p_hero_id:h.hero_id,p_on:on});setNotice(on?`${h.name} is on standby.`:`${h.name} is off standby.`);await load()}
  catch(e){setError(e.message)}finally{setBusy('')}
 };

 const missions=useMemo(()=>(live?.missions||[]).filter(x=>showTest||!x.is_test),[live,showTest]);
 const heroes=useMemo(()=>(live?.heroes||[]).filter(h=>showTest||!h.is_test).filter(h=>heroFilter==='ready'?h.ready:heroFilter==='patrol'?h.on_duty:!h.ready),[live,heroFilter,showTest]);

 if(!session)return <main className={styles.page}><form className={styles.auth} onSubmit={login}>
  <span className={styles.status}>S.O.S. ADMIN</span><h1>Live marketplace</h1>
  <p>Customer requests, Heroes on patrol, and who can take jobs. Operator accounts only.</p>
  <label className={styles.field}>Operator email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
  <label className={styles.field}>Password<PasswordInput required value={password} onChange={e=>setPassword(e.target.value)}/></label>
  {error&&<div className={styles.error}>{error}</div>}
  <button className={styles.primary} disabled={busy==='login'}>{busy==='login'?'Signing in…':'Sign in'}</button></form></main>;

 const c=live?.counts||{};
 return <main className={styles.page}><div className={styles.shell}>
  <header className={m.top}>
   <div><span className={styles.status}>S.O.S. ADMIN · METRO ATLANTA</span><h1>Live marketplace</h1></div>
   <nav className={m.tabs}>
    <a href="/ops/heroes">Hero applications</a><a href="/ops">Admin home</a>
    <button className={showTest?m.tabOn:''} onClick={()=>setShowTest(v=>!v)}>{showTest?'Showing test accounts':'Show test accounts'}</button>
    <button onClick={()=>{setBusy('refresh');load().then(()=>setNotice('Refreshed.')).catch(e=>setError(e.message)).finally(()=>setBusy(''))}}>{busy==='refresh'?'…':'Refresh'}</button>
   </nav>
  </header>
  {error&&<div className={styles.error}>{error}</div>}{notice&&<div className={styles.notice}>{notice}</div>}
  {!live&&<p className={m.empty}>Loading…</p>}

  {live&&<>
   <section className={m.tiles}>
    {[['Waiting for a Hero',c.missions_unmatched,true],['Open requests',c.missions_open],['Offers out now',c.offers_pending],['Requests today',c.missions_today],['Completed today',c.completed_today],['Heroes on patrol',c.heroes_on_duty],['Heroes who can take jobs',c.heroes_ready],['On standby (not fully verified)',c.heroes_standby],['Fully verified Heroes',c.heroes_verified],['Customers',c.customers],['New customers (7 days)',c.customers_new_7d]].map(([k,v,hot])=><div key={k} className={hot&&v>0?m.alert:''}><strong>{v??0}</strong><span>{k}</span></div>)}
   </section>

   <section className={m.card}>
    <span className={m.kicker}>CUSTOMER REQUESTS · ONE OFFER AT A TIME, CLOSEST SUPERHERO FIRST, 2 MINUTES TO ANSWER · UPDATES EVERY 15 SECONDS</span>
    {missions.length===0&&<p className={m.empty}>No customer requests yet.</p>}
    <div className={m.list}>{missions.map(x=><article key={x.id} className={m.item}>
     <div className={m.itemHead}><div><b>{x.service}{x.is_test?' · TEST':''}</b><small>{x.address||'—'}</small></div><span className={`${m.pill} ${['requested','matching'].includes(x.status)?m.pillHot:''}`}>{pretty(x.status)}</span></div>
     <div className={m.facts}>
      <span><em>Customer</em>{x.customer||'—'}{x.customer_phone?` · ${x.customer_phone}`:''}</span>
      <span><em>Hero</em>{x.hero||'Not assigned yet'}</span>
      <span><em>Requested</em>{when(x.created_at)}</span>
      <span><em>Offers</em>{x.offers?.total?`${x.offers.total} sent · ${x.offers.pending} waiting · ${x.offers.declined} declined · ${x.offers.expired} expired`:'None yet'}</span>
      <span><em>Closest Hero offered</em>{x.offers?.nearest_miles!=null?`${Number(x.offers.nearest_miles).toFixed(1)} miles`:'—'}</span>
      <span><em>Price</em>{x.price!=null?`$${Number(x.price).toFixed(0)}`:'—'}</span>
     </div>
    </article>)}</div>
   </section>

   <section className={m.card}>
    <div className={m.listHead}><div><span className={m.kicker}>SUPERHEROS</span><h2>{heroes.length} {heroFilter==='ready'?'can take jobs':heroFilter==='patrol'?'on patrol now':'not cleared yet'}</h2></div>
     <nav className={m.tabs}>
      <button className={heroFilter==='ready'?m.tabOn:''} onClick={()=>setHeroFilter('ready')}>Can take jobs</button>
      <button className={heroFilter==='patrol'?m.tabOn:''} onClick={()=>setHeroFilter('patrol')}>On patrol</button>
      <button className={heroFilter==='off'?m.tabOn:''} onClick={()=>setHeroFilter('off')}>Not cleared</button>
     </nav></div>
    <p className={m.hint}>Standby means the Hero can patrol and get jobs before the background check and license review are done. Switching it never sends them a message.</p>
    {heroes.length===0&&<p className={m.empty}>No Heroes here.</p>}
    <div className={m.list}>{heroes.map(h=><article key={h.hero_id} className={m.item}>
     <div className={m.itemHead}><div><b>{h.name}{h.is_test?' · TEST':''}</b><small>{(h.services||[]).map(s=>SERVICE[s]||s).join(', ')||'No services'}{h.zone?` · ${pretty(h.zone)}`:''}</small></div>
      <span className={`${m.pill} ${h.on_duty?m.pillHot:''}`}>{h.on_duty?'On patrol':h.ready?'Off patrol':'Not cleared'}</span></div>
     <div className={m.facts}>
      <span><em>Clearance</em>{h.verification==='verified'?'Fully verified':h.standby?`Standby since ${when(h.standby_at)}`:'Not cleared'}</span>
      <span><em>Phone</em>{h.phone||'—'}</span>
      <span><em>Last GPS</em>{when(h.last_gps_at)}</span>
      <span><em>Jobs done</em>{h.missions??0}</span>
     </div>
     {h.verification!=='verified'&&<button className={styles.secondary} style={{marginTop:10}} disabled={busy===h.hero_id} onClick={()=>setStandby(h,!h.standby)}>{busy===h.hero_id?'Saving…':h.standby?'Take off standby':'Put on standby'}</button>}
    </article>)}</div>
   </section>
  </>}
 </div></main>;
}
