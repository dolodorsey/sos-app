'use client';

import {useEffect,useMemo,useState} from 'react';
import styles from './SOSCustomerCoverageStatusHost.module.css';
import {observeBody,setData,setText} from '../lib/domObserver';
import {createPortal} from 'react-dom';
import {useAppSlot} from '../lib/useAppSlot';

const COVERAGE_URL='https://cxdqkjvtpilvouwtbgdy.supabase.co/functions/v1/sos-public-coverage';
const normalize=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
// Test accounts (auth app_metadata.test_account / enterprise_test_account) are only ever paired with the
// in-house test Hero, never with real Heroes or real customers (migration 20261125110000). Public coverage
// ignores test Heroes, so a test account skips this client-side lock; the database supply guard still
// refuses any service the test Hero does not cover. Real customers are unaffected.
export const isTestAccountSession=()=>{try{if(typeof window==='undefined')return false;const m=JSON.parse(localStorage.getItem('sos_session'))?.user?.app_metadata||{};return m.test_account===true||m.test_account==='true'||m.enterprise_test_account===true||m.enterprise_test_account==='true'}catch{return false}};

export default function SOSCustomerCoverageStatusHost(){
 const[rows,setRows]=useState([]),[loaded,setLoaded]=useState(false),[notice,setNotice]=useState('');
 const[retry,setRetry]=useState(0),[checking,setChecking]=useState(true);
 const[customerVisible,setCustomerVisible]=useState(false);
 const statusSlot=useAppSlot('status');
 const inSlot=node=>statusSlot?createPortal(node,statusSlot):node;
 useEffect(()=>{
  return observeBody(()=>setCustomerVisible(Boolean(document.querySelector('.sos2-nav'))));
 },[]);
 const map=useMemo(()=>{const next=new Map();for(const row of rows){const full=normalize(row.service_name);next.set(full,Boolean(row.has_verified_supply));next.set(normalize(full.replace(/ help$/,'').replace(/ delivery$/,'')),Boolean(row.has_verified_supply))}return next},[rows]);
 const covered=rows.filter(row=>row.has_verified_supply).length;
 useEffect(()=>{
  let alive=true,controller=null;
  const load=async()=>{
   controller?.abort();
   const request=new AbortController();controller=request;
   const timeout=setTimeout(()=>request.abort(),10000);
   setChecking(true);
   try{
    const r=await fetch(COVERAGE_URL,{headers:{Accept:'application/json'},cache:'no-store',signal:request.signal});
    const d=await r.json().catch(()=>null);
    if(!r.ok||!Array.isArray(d?.sos?.services))throw new Error('Coverage status unavailable');
    if(alive&&controller===request)setRows(d.sos.services);
   }catch{if(alive&&controller===request)setRows([])}
   finally{clearTimeout(timeout);if(alive&&controller===request){setLoaded(true);setChecking(false)}}
  };
  load();const t=setInterval(load,60000);
  return()=>{alive=false;controller?.abort();clearInterval(t)};
 },[retry]);
 useEffect(()=>{
  const apply=()=>{
   for(const button of document.querySelectorAll('.sos2-service-list>button,.sos2-quick-grid>button')){
    if(button.classList.contains('sos2-quick-soon'))continue;
    const strong=button.querySelector('strong');if(!strong)continue;
    const key=normalize(strong.textContent);
    const tester=typeof isTestAccountSession==='function'&&isTestAccountSession();const available=tester||(map.has(key)&&Boolean(map.get(key)));
    setData(button,'verifiedCoverage',available?'active':'activating');
    if(button.classList.contains(styles.unavailable)===available)button.classList.toggle(styles.unavailable,!available);
    let badge=button.querySelector(`.${styles.badge}`);
    if(!badge){badge=document.createElement('span');badge.className=styles.badge;button.appendChild(badge)}
    setText(badge,tester?'Test Hero coverage':available?'Verified coverage':'Coverage activating');
   }
  };
  const stop=observeBody(apply);
  const block=event=>{const button=event.target?.closest?.(`button.${styles.unavailable}`);if(!button)return;event.preventDefault();event.stopImmediatePropagation();setNotice(rows.length?'S.O.S. verified Hero coverage is not active for this service yet. No mission was created.':'S.O.S. coverage status is temporarily unavailable. No mission was created.')};
  document.addEventListener('click',block,true);
  return()=>{stop();document.removeEventListener('click',block,true)};
 },[loaded,rows,map]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),4200);return()=>clearTimeout(t)},[notice]);
 if(!customerVisible)return null;
 if(!loaded)return null;
 if(isTestAccountSession())return notice?<div className={styles.toast} role="status" aria-live="polite" aria-atomic="true">{notice}</div>:null;
 return <>{covered===0&&rows.length===0&&inSlot(<aside className={statusSlot?'sos-status-card':styles.banner} data-sos-coverage-banner="" role="status" aria-live="polite"><i/><div><strong>{rows.length?'Hero coverage is activating.':'Coverage check unavailable.'}</strong><small>{rows.length?`You can browse all ${rows.length} roadside services. Requests unlock service-by-service as real Heroes complete verification and payout onboarding.`:'Mission requests stay locked until verified Hero coverage can be confirmed.'}</small>{rows.length===0&&<button type="button" className={styles.retry} disabled={checking} onClick={()=>setRetry(value=>value+1)}>{checking?'Checking…':'Check coverage again'}</button>}</div></aside>)}{notice&&<div className={styles.toast} role="status" aria-live="polite" aria-atomic="true">{notice}</div>}</>;
}
