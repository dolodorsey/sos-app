'use client';

import { useEffect, useState } from 'react';
import SOSPhoneMock from './SOSPhoneMock';
import { FLOWS, detectInstallFlow, safariFlowFor } from './SOSInstallCoach';
import { TargetChip } from './SOSTapDemo';

// One link for everyone: superherosonstandby.com/download (also /get).
// The page reads the phone and browser and shows ONE button that does the
// next real step for that phone:
//   - App Store approved + iPhone  -> Download on the App Store (checked live)
//   - Instagram/Facebook/TikTok on iPhone -> Open in Safari (one tap)
//   - Instagram/Facebook/TikTok on Android -> Open in Chrome (one tap)
//   - Android Chrome -> Install (native one-tap install)
//   - iPhone Safari/Chrome -> straight into the pointing Home Screen guide
//   - Computer -> QR code to scan with the phone camera

export const APP_STORE_ID = '6761696210';
export const APP_STORE_URL = `https://apps.apple.com/us/app/id${APP_STORE_ID}`;
const ORIGIN = 'https://superherosonstandby.com';
const CUSTOMER_PATH = '/app/?install=1&coach=1';
const HERO_PATH = '/hero/apply/?install=1&coach=1';
const QR_URL = 'https://wfkohcwxxsrhcxhepfql.supabase.co/functions/v1/app-install-qr?url=' + encodeURIComponent(ORIGIN + '/download/');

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

export default function SOSDownloadSmart() {
  const [device, setDevice] = useState(null);
  const [store, setStore] = useState('');
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const touchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const found = detectDevice(navigator.userAgent || '', touchMac);
    setDevice(found);
    track('page_view', { device: found });

    // Live App Store check: the moment Apple approves, iPhones get the App Store button.
    const cb = 'sosAppStore' + Date.now();
    const s = document.createElement('script');
    window[cb] = data => {
      try { if (data && data.resultCount > 0) setStore(data.results[0].trackViewUrl || APP_STORE_URL); } catch {}
      try { delete window[cb]; } catch {}
      s.remove();
    };
    s.src = `https://itunes.apple.com/lookup?id=${APP_STORE_ID}&country=us&callback=${cb}`;
    s.async = true;
    s.onerror = () => s.remove();
    document.head.appendChild(s);

    const onPrompt = event => { event.preventDefault(); setPromptEvent(event); };
    const onInstalled = () => { setInstalled(true); track('app_install', { platform:'android', variant:'download_page' }); };
    addEventListener('beforeinstallprompt', onPrompt);
    addEventListener('appinstalled', onInstalled);
    return () => { removeEventListener('beforeinstallprompt', onPrompt); removeEventListener('appinstalled', onInstalled); };
  }, []);

  const installAndroid = async () => {
    track('app_install_click', { platform:'android', variant: promptEvent ? 'native_prompt' : 'guide' });
    if (!promptEvent) { location.href = CUSTOMER_PATH; return; }
    const result = await promptEvent.prompt();
    setPromptEvent(null);
    if (result?.outcome === 'accepted') setInstalled(true);
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(ORIGIN + '/download/'); setCopied(true); track('cta_click', { cta:'download_copy_link' }); } catch {}
  };

  // Primary button for this phone.
  let primary = null;
  let note = '';
  const iosLike = device === 'ios' || device === 'ios-inapp';
  if (store && iosLike) {
    primary = { label: 'Download on the App Store', href: store, cta: 'app_store' };
    note = 'Free. Opens the App Store.';
  } else if (device === 'ios-inapp') {
    primary = { label: 'Open in Safari', href: safari(CUSTOMER_PATH), cta: 'open_safari' };
    note = 'Then we point to each tap. Takes 10 seconds.';
  } else if (device === 'ios') {
    primary = { label: 'Add S.O.S. to my iPhone', href: CUSTOMER_PATH, cta: 'ios_add' };
    note = 'A few taps. We point to each one on your screen.';
  } else if (device === 'android-inapp') {
    primary = { label: 'Open in Chrome', href: chrome('/app/?install=1'), cta: 'open_chrome' };
    note = 'Then tap Install. Takes 10 seconds.';
  } else if (device === 'android') {
    primary = { label: installed ? 'Installed ✓' : 'Install S.O.S.', onClick: installAndroid, cta: 'android_install' };
    note = installed ? 'Find S.O.S. with your other apps.' : 'One tap. No Play Store needed.';
  }

  let previewFlow = null;
  let previewIntro = '';
  if (device && !(store && iosLike)) {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    if (device === 'ios') { previewFlow = detectInstallFlow(); previewIntro = 'HERE’S EVERY TAP'; }
    else if (device === 'ios-inapp') { previewFlow = safariFlowFor(ua); previewIntro = 'THEN IN SAFARI'; }
    else if (device === 'android-inapp') { previewFlow = 'android'; previewIntro = 'THEN IN CHROME'; }
    else if (device === 'android' && !promptEvent && !installed) { previewFlow = 'android'; previewIntro = 'HERE’S EVERY TAP'; }
  }

  const heroHref = device === 'ios-inapp' ? safari(HERO_PATH) : device === 'android-inapp' ? chrome('/hero/apply/?install=1') : HERO_PATH;
  const mobile = device && device !== 'desktop';

  return <div className="sos-dl">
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

    {device === null && <div className="placeholder" aria-hidden="true"/>}

    {device === 'desktop' && <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="qr" src={QR_URL} alt="QR code: scan with your phone camera to get S.O.S." width="220" height="220"/>
      <p className="note"><strong style={{color:'#F5F0E8'}}>Point your phone camera here.</strong><br/>Tap the link that pops up and you&apos;re in.</p>
    </>}

    {primary && (primary.href
      ? <a className="go" href={primary.href} onClick={() => track('cta_click', { cta: primary.cta, device })}>{primary.label}</a>
      : <button type="button" className="go" onClick={primary.onClick} disabled={installed}>{primary.label}</button>)}
    {primary && note && <p className="note">{note}</p>}

    {previewFlow && <StepPreview flow={previewFlow} intro={previewIntro}/>}

    <a className="hero" href={heroHref} onClick={() => track('cta_click', { cta:'hero_apply', device })}>I&apos;m a SUPERHERO (service provider)</a>

    {mobile && <button type="button" className="copy" onClick={copyLink}>{copied ? 'Link copied ✓' : 'Not working? Copy the link'}</button>}
  </div>;
}

// Looping preview: each step's exact button, pointed at, before they start.
export function StepPreview({ flow, intro }) {
  const steps = FLOWS[flow] || [];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (steps.length < 2) return;
    const t = setInterval(() => setI(n => (n + 1) % steps.length), 2800);
    return () => clearInterval(t);
  }, [steps.length]);
  if (!steps.length) return null;
  const step = steps[Math.min(i, steps.length - 1)];
  return <div className="pv" onClick={() => setI(n => (n + 1) % steps.length)}>
    <style jsx>{`
      .pv{width:100%;text-align:left;padding:14px 14px 12px;border-radius:18px;background:linear-gradient(150deg,#121d2c,#05080d);border:1px solid rgba(255,59,66,.35);cursor:pointer}
      .k{font:900 10px/1 Arial;letter-spacing:.16em;color:#ff6a70}
      .h{margin:6px 0 0;font:800 17px/1.1 'Barlow Condensed','DM Sans',Arial,sans-serif;text-transform:uppercase;color:#F5F0E8;min-height:38px}
      .ph{display:flex;gap:14px;align-items:center;margin-top:10px}
      .pt{display:flex;flex-direction:column;align-items:flex-start;gap:9px}
      .tap{font:900 22px/1 'Barlow Condensed',Arial,sans-serif;color:#F5F0E8}
      .pt small{color:rgba(245,240,232,.65);font-size:.8rem;line-height:1.3}
      .d{display:flex;gap:6px;margin-top:10px}.d i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.18)}.d i.on{background:#ff3b42;width:22px;border-radius:6px}
    `}</style>
    <span className="k">{intro} · STEP {i + 1} OF {steps.length}</span>
    <div className="ph">{flow === 'ipad_safari' ? null : <SOSPhoneMock key={flow + i} scene={step.scene} width={128}/>}<div className="pt"><span className="tap">TAP</span><TargetChip scene={step.scene}/><small>{step.hint}</small></div></div>
    <div className="d" aria-hidden="true">{steps.map((_, n) => <i key={n} className={n === i ? 'on' : ''}/>)}</div>
  </div>;
}
