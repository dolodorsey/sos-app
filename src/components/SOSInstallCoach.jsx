'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { TargetChip } from './SOSTapDemo';
import SOSPhoneMock from './SOSPhoneMock';

// Step-by-step "add S.O.S. to your Home Screen" coach.
// The card moves to where the next tap happens and points at it with an
// animated arrow. Browser buttons live outside the page, so we place the
// pointer at the edge of the screen where that browser puts the button.
// iOS 26 Safari (default "Compact" tabs) hides Share inside the ••• menu.

const Icon = ({ name }) => {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'more') return <svg {...common}><circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/></svg>;
  if (name === 'share') return <svg {...common}><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>;
  if (name === 'add') return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>;
  if (name === 'menu') return <svg {...common}><circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/></svg>;
  if (name === 'toggle') return <svg {...common}><rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="17" cy="12" r="3" fill="currentColor"/></svg>;
  if (name === 'safari') return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>;
  return <svg {...common}><path d="M5 12l5 5L20 7"/></svg>;
};

// target: where the arrow points. place: where the card sits.
export const FLOWS = {
  ios_safari_26: [
    { icon: 'more', title: 'Tap the ••• button', body: 'Bottom right, next to the address bar.', target: 'bottom-right', place: 'top', scene: 'safari26_bar', where: 'bottom-right', hint: 'Bottom right corner' },
    { icon: 'share', title: 'Tap Share', body: 'It’s in the menu that just opened.', target: 'bottom-right-menu', place: 'top', scene: 'safari26_menu', where: 'bottom-right-menu', hint: 'In the menu that opened' },
    { icon: 'add', title: 'Tap “Add to Home Screen”', body: 'Scroll down the share sheet. If you don’t see it, tap “View More”.', target: 'sheet', place: 'top', scene: 'share_sheet', where: 'sheet', hint: 'Scroll down to find it' },
    { icon: 'toggle', title: 'Keep “Open as Web App” on, then tap Add', body: 'Add is in the top right corner.', target: 'top-right', place: 'middle', scene: 'add26', where: 'top-right', hint: 'Top right · keep “Open as Web App” on' },
  ],
  ios_safari_classic: [
    { icon: 'share', title: 'Tap the Share button', body: 'Middle of the toolbar at the bottom of Safari.', target: 'bottom-center', place: 'top', scene: 'safari_classic_bar', where: 'bottom-center', hint: 'Bottom middle of the screen' },
    { icon: 'add', title: 'Tap “Add to Home Screen”', body: 'Scroll down the share sheet to find it.', target: 'sheet', place: 'top', scene: 'share_sheet', where: 'sheet', hint: 'Scroll down to find it' },
    { icon: 'check', title: 'Tap Add', body: 'Top right corner. S.O.S. lands on your Home Screen.', target: 'top-right', place: 'middle', scene: 'add_classic', where: 'top-right', hint: 'Top right corner' },
  ],
  ipad_safari: [
    { icon: 'share', title: 'Tap the Share button', body: 'Top right of Safari, next to the address bar.', target: 'top-right', place: 'middle', scene: 'safari_classic_bar', where: 'top-right', hint: 'Top right of Safari' },
    { icon: 'add', title: 'Tap “Add to Home Screen”', body: 'Scroll down the share menu to find it.', target: 'top-right', place: 'middle', scene: 'share_sheet', where: 'top-right-menu', hint: 'Scroll down to find it' },
    { icon: 'check', title: 'Tap Add', body: 'S.O.S. lands on your Home Screen.', target: 'top-right', place: 'middle', scene: 'add_classic', where: 'center', hint: 'Top right of the pop-up' },
  ],
  ios_chrome: [
    { icon: 'share', title: 'Tap the Share button', body: 'Top left, next to the address bar (square with an arrow).', target: 'top-left', place: 'top', scene: 'chrome_ios_bar', where: 'top-left', hint: 'Top left, by the address bar' },
    { icon: 'add', title: 'Tap “Add to Home Screen”', body: 'Scroll down the share sheet. If you don’t see it, tap “More”.', target: 'sheet', place: 'top', scene: 'share_sheet', where: 'sheet', hint: 'Scroll down to find it' },
    { icon: 'check', title: 'Tap Add', body: 'Top right corner. S.O.S. lands on your Home Screen.', target: 'top-right', place: 'middle', scene: 'add_classic', where: 'top-right', hint: 'Top right corner' },
  ],
  ios_other: [
    { icon: 'safari', title: 'Open this page in Safari', body: 'This app’s browser can’t add apps. Tap Open in Safari. Nothing happens? Tap ••• at the top and choose Open in browser.', target: 'none', place: 'middle', copy: true, safari: true, scene: 'inapp_menu', where: 'top-right-menu', hint: 'Or tap ••• at the top → Open in browser' },
  ],
  android: [
    { icon: 'menu', title: 'Tap the ⋮ menu', body: 'Top right corner of Chrome.', target: 'top-right', place: 'middle', scene: 'android_bar', where: 'top-right', hint: 'Top right corner' },
    { icon: 'add', title: 'Tap “Install app” or “Add to Home screen”', body: 'It’s in the menu that just opened.', target: 'top-right-menu', place: 'bottom', scene: 'android_menu', where: 'top-right-menu', hint: 'In the menu that opened' },
    { icon: 'check', title: 'Tap Install', body: 'S.O.S. lands with your other apps.', target: 'none', place: 'middle', scene: 'android_dialog', where: 'center', hint: 'In the pop-up' },
  ],
};

// Which Safari steps to preview for an iPhone, even from inside Instagram or Facebook.
export function safariFlowFor(ua) {
  if (/ipad/i.test(ua)) return 'ipad_safari';
  const os = Number((ua.match(/OS (\d+)_/) || [])[1] || 0);
  return os >= 26 ? 'ios_safari_26' : 'ios_safari_classic';
}

export function detectInstallFlow() {
  if (typeof navigator === 'undefined') return 'android';
  const ua = navigator.userAgent || '';
  const iPad = /ipad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const iOS = iPad || /iphone|ipod/i.test(ua);
  if (iOS) {
    if (/CriOS/i.test(ua)) return 'ios_chrome';
    if (/FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//i.test(ua)) return 'ios_other';
    if (iPad) return 'ipad_safari';
    const version = Number((ua.match(/Version\/(\d+)/) || [])[1] || 0);
    return version >= 26 ? 'ios_safari_26' : 'ios_safari_classic';
  }
  return 'android';
}

export default function SOSInstallCoach({ flow, onClose, onDone }) {
  const steps = FLOWS[flow] || FLOWS.android;
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const step = steps[index];
  const last = index === steps.length - 1;
  const advanced = useRef(-1);

  // When the browser's own menu / share sheet takes focus, move ahead to the next tap.
  useEffect(() => {
    const onBlur = () => {
      if (advanced.current === index || last) return;
      advanced.current = index;
      setIndex(current => Math.min(current + 1, steps.length - 1));
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [index, last, steps.length]);

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(location.origin + location.pathname); setCopied(true); } catch { setCopied(false); }
  };

  const dots = useMemo(() => steps.map((_, i) => <i key={i} className={i === index ? 'on' : i < index ? 'done' : ''}/>), [steps, index]);

  return <div className={`sos-coach place-${step.place} target-${step.target}`} role="dialog" aria-modal="false" aria-label="Add S.O.S. to your Home Screen">
    <style jsx>{`
      .sos-coach{position:fixed;inset:0;z-index:2147483001;pointer-events:none;background:rgba(2,6,9,.28);font-family:'DM Sans',Arial,sans-serif}
      .bub{pointer-events:auto;position:absolute;width:max-content;max-width:min(330px,calc(100vw - 20px));padding:10px 12px 9px;border-radius:16px;background:#0b111a;border:2px solid #ff3b42;box-shadow:0 14px 40px rgba(0,0,0,.6),0 0 0 5px rgba(227,0,11,.12);color:#fff;
        transition:top .45s cubic-bezier(.2,.8,.2,1),bottom .45s cubic-bezier(.2,.8,.2,1),left .45s,right .45s}
      .lay{display:flex;gap:11px;align-items:center}.txt{min-width:0;flex:1}
      .top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
      .n{font:900 10px/1 Arial;letter-spacing:.14em;color:#ff6a70}
      .x{pointer-events:auto;width:24px;height:24px;min-height:0;padding:0;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font-size:15px;line-height:24px;cursor:pointer}
      .do{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:900 21px/1 'Barlow Condensed',Arial,sans-serif;text-transform:uppercase;letter-spacing:.01em}
      .hint{margin:7px 0 0;font:600 12px/1.3 'DM Sans',Arial,sans-serif;color:rgba(235,241,248,.7)}
      .foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:9px}
      .dots{display:flex;gap:5px}.dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.2)}.dots i.on{background:#ff3b42;width:18px;border-radius:5px}.dots i.done{background:#34d399}
      .btns{display:flex;gap:6px}
      button,.link{min-height:32px;border-radius:10px;padding:0 12px;font:800 12px/1 Arial;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}
      .ghost{border:1px solid rgba(255,255,255,.2);background:transparent;color:#dce3ec}
      .go{border:0;background:#e3000b;color:#fff}
      .arrow{position:absolute;pointer-events:none;color:#ff3b42;filter:drop-shadow(0 0 12px rgba(227,0,11,.9))}
      .arrow svg{display:block;width:58px;height:58px}
      .up svg{transform:rotate(180deg)}
      /* bubble sits next to the button; arrow points right at it */
      .target-bottom-right .bub{right:10px;bottom:calc(74px + env(safe-area-inset-bottom))}
      .target-bottom-right .arrow{right:14px;bottom:calc(6px + env(safe-area-inset-bottom));animation:bounceDown .9s ease-in-out infinite}
      .target-bottom-center .bub{left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom))}
      .target-bottom-center .arrow{left:calc(50% - 29px);bottom:calc(6px + env(safe-area-inset-bottom));animation:bounceDown .9s ease-in-out infinite}
      .target-bottom-right-menu .bub{right:10px;top:calc(14px + env(safe-area-inset-top))}
      .target-bottom-right-menu .arrow{display:none}
      .target-sheet .bub{left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top))}
      .target-sheet .arrow{display:none}
      .target-top-right .bub{right:10px;top:calc(72px + env(safe-area-inset-top))}
      .target-top-right .arrow{right:14px;top:calc(6px + env(safe-area-inset-top));animation:bounceUp .9s ease-in-out infinite}
      .target-top-left .bub{left:10px;top:calc(72px + env(safe-area-inset-top))}
      .target-top-left .arrow{left:14px;top:calc(6px + env(safe-area-inset-top));animation:bounceUp .9s ease-in-out infinite}
      .target-top-right-menu .bub{right:10px;bottom:calc(20px + env(safe-area-inset-bottom))}
      .target-top-right-menu .arrow{display:none}
      .target-none .bub{left:50%;transform:translateX(-50%);top:38%}
      .target-none .arrow{display:none}
      @keyframes bounceDown{0%,100%{translate:0 0}50%{translate:0 9px}}
      @keyframes bounceUp{0%,100%{translate:0 0}50%{translate:0 -9px}}
      @media (prefers-reduced-motion: reduce){.arrow{animation:none!important}.bub{transition:none}}
    `}</style>
    <div className={`arrow ${/^top-(left|right)$|top-right-menu/.test(step.target) ? 'up' : 'down'}`} aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M32 6v40" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/><path d="M13 29l19 21 19-21" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
    <div className="bub">
      <div className="lay">
      {flow !== 'ipad_safari' && <SOSPhoneMock key={flow + index} scene={step.scene} width={122}/>}
      <div className="txt">
      <div className="top"><span className="n">STEP {index + 1} OF {steps.length}</span><button className="x" onClick={onClose} aria-label="Close install guide">×</button></div>
      {step.safari
        ? <div className="do"><a className="go link" href={'x-safari-' + location.href}>Open in Safari</a><button className="ghost" onClick={copyLink}>{copied ? 'Copied ✓' : 'Copy link'}</button></div>
        : <div className="do"><span>Tap</span><TargetChip scene={step.scene}/></div>}
      {step.hint && <p className="hint">{step.hint}</p>}
      </div>
      </div>
      {steps.length > 1 && <div className="foot">
        <div className="dots" aria-hidden="true">{dots}</div>
        <div className="btns">
          {index > 0 && <button className="ghost" onClick={() => setIndex(index - 1)}>Back</button>}
          {last ? <button className="go" onClick={onDone}>Done</button> : <button className="go" onClick={() => setIndex(index + 1)}>Next</button>}
        </div>
      </div>}
      <span className="sr" style={{position:'absolute',width:1,height:1,overflow:'hidden',clip:'rect(0 0 0 0)'}}>{step.title}. {step.body}</span>
    </div>
  </div>;
}
