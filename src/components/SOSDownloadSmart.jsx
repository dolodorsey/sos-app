'use client';

import { useEffect, useState } from 'react';

export const APP_STORE_ID = '6761696210';
export const APP_STORE_URL = `https://apps.apple.com/us/app/id${APP_STORE_ID}`;
const ORIGIN = 'https://superherosonstandby.com';
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|Twitter|Line\/|GSA\//i;

export function detectDevice(ua, touchMac) {
  const iPad = /ipad/i.test(ua) || touchMac;
  const ios = iPad || /iphone|ipod/i.test(ua);
  const android = /android/i.test(ua);
  const inApp = IN_APP.test(ua);
  if (ios) return inApp ? 'ios-inapp' : 'ios';
  if (android) return inApp ? 'android-inapp' : 'android';
  return 'desktop';
}

const safari = path => 'x-safari-https://' + ORIGIN.replace('https://', '') + path;
const chrome = path => 'intent://' + ORIGIN.replace('https://', '') + path
  + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(ORIGIN + path) + ';end';

function track(type, metadata = {}) {
  try { void window.khgTrack?.(type, { app:'sos', surface:'download_page', ...metadata }); } catch {}
}

export default function SOSDownloadSmart({provider=false}) {
  const [device,setDevice]=useState(null);
  const [ready,setReady]=useState(false);
  const [installed,setInstalled]=useState(false);
  const [message,setMessage]=useState('');
  const [store,setStore]=useState(false);
  const path=provider?'/hero/get/':'/get/';
  const destination=provider?'/hero/apply/':'/app/';
  const audience=provider?'provider':'customer';
  useEffect(()=>{
    const found=detectDevice(navigator.userAgent,navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    setDevice(found);
    setInstalled(Boolean(window.Capacitor?.isNativePlatform?.() || navigator.standalone || matchMedia('(display-mode: standalone)').matches));
    const available=()=>setReady(true);
    const finish=()=>{
      window.sosInstallPrompt=null;
      setInstalled(true);
      track('app_install',{audience,variant:'sos_'+audience+'_pwa',platform:found});
    };
    setReady(Boolean(window.sosInstallPrompt));
    window.addEventListener('beforeinstallprompt',available);
    window.addEventListener('appinstalled',finish);
    let script;
    const cb='sosStore'+Date.now();
    if (!provider && found.startsWith('ios')) {
      script=document.createElement('script');
      window[cb]=data=>setStore(data?.results?.some(r=>String(r.trackId)===APP_STORE_ID) || false);
      script.src='https://itunes.apple.com/lookup?id='+APP_STORE_ID+'&country=us&callback='+cb;
      document.head.appendChild(script);
    }
    return ()=>{
      script?.remove();
      delete window[cb];
      window.removeEventListener('beforeinstallprompt',available);
      window.removeEventListener('appinstalled',finish);
    };
  },[provider,audience]);
  const record=variant=>track('app_install_click',{audience,platform:device,variant});
  async function install(){
    const prompt=window.sosInstallPrompt;
    if (!prompt) return setReady(false);
    window.sosInstallPrompt=null;
    setReady(false);
    record('native_prompt');
    try {
      const result=await prompt.prompt();
      if(result?.outcome==='accepted') setMessage('Installation requested.');
    } catch { setMessage('Use the browser menu to add S.O.S.'); }
  }
  const embedded=device?.endsWith('-inapp');
  const ios=device?.startsWith('ios');
  const desktop=device==='desktop';
  const link=ORIGIN+path;
  return <div data-install-controls="" className="sos-dl">
    <style jsx>{`
      .sos-dl{display:flex;flex-direction:column;align-items:center;gap:14px;width:100%;max-width:340px}
      .go{width:100%;min-height:60px;border:0;border-radius:16px;background:#E53E3E;color:#080808;font:800 1.1rem/1 'DM Sans',system-ui,sans-serif;display:flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer;box-shadow:0 12px 30px rgba(229,62,62,.32)}
      .go:active{transform:scale(.985)}
      .note{margin:0;color:rgba(245,240,232,.6);font-size:.85rem;line-height:1.45}
      .hero{width:100%;min-height:50px;border-radius:14px;border:1px solid rgba(245,240,232,.2);color:#F5F0E8;font:600 .95rem/1 'DM Sans',system-ui,sans-serif;display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:10px}
      .copy{border:0;background:transparent;color:rgba(245,240,232,.45);font:600 .8rem/1 'DM Sans',system-ui,sans-serif;text-decoration:underline;cursor:pointer;padding:8px}
      .qr{width:220px;height:220px;border-radius:18px;background:#fff;padding:10px}
      .placeholder{width:100%;min-height:60px}
    `}</style>


    {device && !installed && <>
      {desktop && <><img className="qr" alt="Scan to get S.O.S. on your phone" src={'https://wfkohcwxxsrhcxhepfql.supabase.co/functions/v1/app-install-qr?url='+encodeURIComponent(link)}/><strong>Scan with your phone camera</strong></>}
      {store && <a className="go" href={APP_STORE_URL} onClick={()=>record('app_store')}>Download on the App Store</a>}
      {embedded ? <>
        <a className="go" href={ios?safari(path):chrome(path)} onClick={()=>record('external_browser')}>Open in {ios?'Safari':'Chrome'}</a>
        <p>If the page stays here, tap the browser menu and choose Open in browser.</p>
        <button className="hero" style={{background:'transparent'}} onClick={async()=>{try{await navigator.clipboard.writeText(link);setMessage('Link copied')}catch{setMessage(link)}}}>Copy link</button>
      </> : ready ? <button className="go" onClick={install}>Install {provider?'S.O.S. Hero':'S.O.S.'}</button> :
      ios ? <div style={{textAlign:'left',lineHeight:1.6}}>
        <strong>Add to Home Screen</strong>
        <ol style={{paddingLeft:22}}>
          <li>In Safari, tap <b>Share</b>. Look under ••• if hidden.</li>
          <li>Scroll to <b>Add to Home Screen</b>. Try View More or Edit Actions if needed.</li>
          <li>Leave <b>Open as Web App</b> on if shown. Tap <b>Add</b>.</li>
        </ol>
      </div> : !desktop && <p>In Chrome, tap ⋮ → Install app or Add to Home screen → Install.</p>}
      <div role="status" style={{overflowWrap:'anywhere'}}>{message}</div>
    </>}
    <a className={installed?'go':'hero'} href={destination} onClick={()=>track('cta_click',{audience,cta:'open_web_app'})}>{provider?'Open SUPERHERO portal':'Open S.O.S. now'}</a>
    <a style={{color:'#ddd',padding:12}} href={provider?'/get/':'/hero/get/'}>{provider?'Need roadside help?':'I’m a SUPERHERO (service provider)'}</a>
  </div>;
}
