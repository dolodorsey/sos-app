'use client';

// Animated close-up of the exact button to press, with a red arrow pointing at
// it and a tap ripple, plus a mini phone showing WHERE on the screen it is.
// Used by the install guide (one scene per step) and the download page preview.

const I = {
  share: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>,
  plus: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>,
  copy: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>,
  star: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 3 1.1-6.2L3 9.7l6.2-.9z"/></svg>,
  book: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/></svg>,
  tabs: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>,
  phone: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 9v6M9 12h6"/></svg>,
  safari: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>,
  more: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>,
  lock: <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.4"/></svg>,
};

const URL_TEXT = 'superherosonstandby.com';

// Each scene: what the close-up shows. The element with className "t" is what to tap.
// arrow: 'down' = arrow above the target pointing down; 'left' = arrow to the right pointing left; 'up' = arrow below pointing up.
function Scene({ name }) {
  switch (name) {
    case 'safari26_bar': return <div className="bar dark bottom"><span className="ico">‹</span><span className="pill">{I.lock} {URL_TEXT}</span><span className="t round" data-arrow="down">•••</span></div>;
    case 'safari26_menu': return <div className="menu"><div className="row t" data-arrow="left">{I.share}<b>Share</b></div><div className="row">{I.book}Add to Bookmarks</div><div className="row">{I.star}Add to Favorites</div></div>;
    case 'share_more': return <div className="menu sheet"><div className="row">{I.copy}Copy</div><div className="row t" data-arrow="left">{I.more}<b>View More</b></div><small className="hint">Round button at the end of the Copy row</small></div>;
    case 'share_sheet': return <div className="menu sheet"><div className="row">{I.copy}Copy</div><div className="row">{I.star}Add to Favorites</div><div className="row t" data-arrow="left">{I.plus}<b>Add to Home Screen</b></div><small className="hint">Scroll down if you don&apos;t see it</small></div>;
    case 'add26': return <div className="addsheet"><div className="hdr"><span className="blue">Cancel</span><b>Add to Home Screen</b><span className="blue strong t" data-arrow="up">Add</span></div><div className="row soft"><img src="/sos-app-icon-192.png" alt="" width="22" height="22"/>S.O.S.</div><div className="row soft">Open as Web App<span className="toggle"/></div></div>;
    case 'safari_classic_bar': return <div className="bar light bottom"><span className="ico gray">‹</span><span className="ico gray">›</span><span className="ico blue t" data-arrow="down">{I.share}</span><span className="ico blue">{I.book}</span><span className="ico blue">{I.tabs}</span></div>;
    case 'add_classic': return <div className="addsheet"><div className="hdr"><span className="blue">Cancel</span><b>Add to Home Screen</b><span className="blue strong t" data-arrow="up">Add</span></div><div className="row soft"><img src="/sos-app-icon-192.png" alt="" width="22" height="22"/>S.O.S.</div></div>;
    case 'chrome_ios_bar': return <div className="bar light top"><span className="ico t" data-arrow="up">{I.share}</span><span className="pill">{I.lock} {URL_TEXT}</span><span className="ico">⋯</span></div>;
    case 'android_bar': return <div className="bar light top"><span className="pill">{I.lock} {URL_TEXT}</span><span className="ico box">1</span><span className="t round dark-ink" data-arrow="up">⋮</span></div>;
    case 'android_menu': return <div className="menu light"><div className="row">New tab</div><div className="row">Bookmarks</div><div className="row t" data-arrow="left">{I.phone}<b>Install app / Add to Home screen</b></div></div>;
    case 'android_dialog': return <div className="dialog"><div className="drow"><img src="/sos-app-icon-192.png" alt="" width="30" height="30"/><div><b>Install app</b><small>S.O.S.</small></div></div><div className="dbtns"><span>Cancel</span><span className="t green" data-arrow="up">Install</span></div></div>;
    case 'inapp_menu': return <div className="menu"><div className="row">{I.copy}Copy link</div><div className="row t" data-arrow="left">{I.safari}<b>Open in browser</b></div></div>;
    default: return null;
  }
}

// Where the button is on the phone screen.
const SPOTS = {
  'bottom-right': { right: '12%', bottom: '5%' },
  'bottom-right-menu': { right: '16%', bottom: '24%' },
  'bottom-center': { left: '50%', bottom: '5%' },
  sheet: { left: '50%', bottom: '30%' },
  'top-right': { right: '12%', top: '6%' },
  'top-right-menu': { right: '20%', top: '22%' },
  'top-left': { left: '18%', top: '6%' },
  center: { left: '50%', top: '50%' },
  none: null,
};

export default function SOSTapDemo({ scene, where = 'none', label }) {
  const spot = SPOTS[where] || null;
  return <div className="tapdemo" aria-hidden="true">
    <style jsx>{`
      .tapdemo{display:flex;gap:10px;align-items:stretch;width:100%;margin:12px 0 4px}
      .map{flex:0 0 46px;height:88px;align-self:center;border-radius:10px;border:2px solid rgba(255,255,255,.35);position:relative;background:rgba(255,255,255,.04)}
      .map:before{content:'';position:absolute;left:50%;top:4px;width:14px;height:3px;margin-left:-7px;border-radius:3px;background:rgba(255,255,255,.3)}
      .dot{position:absolute;width:10px;height:10px;margin:-5px;border-radius:50%;background:#ff3b42;box-shadow:0 0 0 0 rgba(255,59,66,.7);animation:ping 1.4s ease-out infinite}
      .maplbl{position:absolute;left:0;right:0;bottom:-15px;text-align:center;font:800 8px/1 Arial;letter-spacing:.1em;color:rgba(255,255,255,.5)}
      .stage{flex:1;min-width:0;min-height:96px;border-radius:14px;background:#1b2330;border:1px solid rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;padding:26px 10px 22px;position:relative;overflow:hidden}
      .stage :global(.bar){display:flex;align-items:center;gap:8px;width:100%;padding:7px 9px;border-radius:16px;font:600 10px/1 -apple-system,Arial,sans-serif}
      .stage :global(.bar.dark){background:#2c2c2e;color:#fff}
      .stage :global(.bar.light){background:#f2f2f7;color:#111}
      .stage :global(.pill){flex:1;min-width:0;display:flex;align-items:center;gap:4px;padding:6px 8px;border-radius:10px;background:rgba(120,120,128,.24);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .stage :global(.pill.wide){position:relative;padding-right:28px}
      .stage :global(.ico){display:grid;place-items:center;min-width:20px;font-size:15px}
      .stage :global(.ico.box){width:17px;height:17px;min-width:0;border:1.6px solid #111;border-radius:4px;font:800 9px/1 Arial}
      .stage :global(.gray){color:#b0b0b5}.stage :global(.blue){color:#0a84ff}.stage :global(.strong){font-weight:800}
      .stage :global(.round){display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:rgba(120,120,128,.3);font-weight:900;letter-spacing:1px}
      .stage :global(.dark-ink){color:#111;background:transparent;font-size:18px}
      .stage :global(.inpill){position:absolute;right:6px;top:50%;margin-top:-10px;width:20px;height:20px;display:grid;place-items:center;color:#111;border-radius:6px}
      .stage :global(.menu){width:100%;border-radius:12px;background:#2c2c2e;color:#fff;overflow:hidden;font:500 11px/1 -apple-system,Arial,sans-serif}
      .stage :global(.menu.light){background:#fff;color:#111}
      .stage :global(.menu .row){display:flex;align-items:center;gap:8px;padding:8px 10px;border-top:1px solid rgba(128,128,128,.25)}
      .stage :global(.menu .row:first-child){border-top:0}
      .stage :global(.hint){display:block;padding:5px 10px 7px;color:#9aa;font:600 9px/1 Arial}
      .stage :global(.addsheet){width:100%;border-radius:12px;background:#1c1c1e;color:#fff;font:500 10.5px/1 -apple-system,Arial,sans-serif;overflow:visible}
      .stage :global(.hdr){display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 10px;border-bottom:1px solid rgba(128,128,128,.25)}
      .stage :global(.hdr b){font-size:10.5px}
      .stage :global(.row.soft){display:flex;align-items:center;gap:8px;padding:7px 10px;justify-content:flex-start}
      .stage :global(.row.soft img){border-radius:5px}
      .stage :global(.toggle){margin-left:auto;width:28px;height:16px;border-radius:9px;background:#34c759;position:relative}
      .stage :global(.toggle:after){content:'';position:absolute;right:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#fff}
      .stage :global(.dialog){width:100%;border-radius:14px;background:#fff;color:#111;padding:10px 12px;font:500 11px/1.2 Roboto,Arial,sans-serif}
      .stage :global(.drow){display:flex;gap:9px;align-items:center}.stage :global(.drow img){border-radius:7px}
      .stage :global(.drow small){display:block;color:#666;margin-top:2px}
      .stage :global(.dbtns){display:flex;justify-content:flex-end;gap:16px;margin-top:9px;font-weight:700;color:#1a73e8}
      .stage :global(.green){color:#fff;background:#1a73e8;padding:6px 12px;border-radius:14px}
      /* the thing to tap */
      .stage :global(.t){position:relative;z-index:1;outline:2.5px solid #ff3b42;outline-offset:2px;border-radius:8px;animation:glow 1.6s ease-in-out infinite}
      .stage :global(.t:after){content:'';position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;background:rgba(255,59,66,.55);animation:tap 1.6s ease-out infinite;pointer-events:none}
      .stage :global(.t:before){position:absolute;z-index:2;color:#ff3b42;font:900 22px/1 Arial;text-shadow:0 0 8px rgba(227,0,11,.9);pointer-events:none}
      .stage :global(.t[data-arrow='down']:before){content:'⬇';left:50%;bottom:calc(100% + 4px);margin-left:-9px;animation:bdown .8s ease-in-out infinite}
      .stage :global(.t[data-arrow='up']:before){content:'⬆';left:50%;top:calc(100% + 4px);margin-left:-9px;animation:bup .8s ease-in-out infinite}
      .stage :global(.t[data-arrow='left']:before){content:'⬅';right:6px;top:50%;margin-top:-11px;animation:bleft .8s ease-in-out infinite}
      @keyframes ping{0%{box-shadow:0 0 0 0 rgba(255,59,66,.7)}100%{box-shadow:0 0 0 12px rgba(255,59,66,0)}}
      @keyframes glow{0%,100%{outline-color:#ff3b42}50%{outline-color:rgba(255,59,66,.35)}}
      @keyframes tap{0%,40%{transform:scale(.2);opacity:0}55%{opacity:1}100%{transform:scale(3);opacity:0}}
      @keyframes bdown{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}
      @keyframes bup{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      @keyframes bleft{0%,100%{transform:translateX(0)}50%{transform:translateX(-5px)}}
      @media (prefers-reduced-motion: reduce){.dot,.stage :global(.t),.stage :global(.t:after),.stage :global(.t:before){animation:none!important}}
    `}</style>
    {spot && <div className="map" title="Where it is on your screen"><span className="dot" style={spot}/><span className="maplbl">HERE</span></div>}
    <div className="stage" aria-label={label || ''}><Scene name={scene}/></div>
  </div>;
}

// Just the button itself, small, for the one-line instruction ("Tap [•••]").
const CHIPS = {
  safari26_bar: ['round', '•••'],
  safari26_menu: ['row', 'share', 'Share'],
  share_more: ['row', 'more', 'View More'],
  share_sheet: ['row', 'plus', 'Add to Home Screen'],
  add26: ['blue', 'Add'],
  add_classic: ['blue', 'Add'],
  safari_classic_bar: ['icon', 'share'],
  chrome_ios_bar: ['icon', 'share'],
  android_bar: ['round', '⋮'],
  android_menu: ['row', 'phone', 'Install app'],
  android_dialog: ['btn', 'Install'],
  inapp_menu: ['row', 'safari', 'Open in browser'],
};

export function TargetChip({ scene }) {
  const c = CHIPS[scene];
  if (!c) return null;
  const [kind, a, b] = c;
  return <span className={`chip chip-${kind}`}>
    <style jsx>{`
      .chip{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;font:700 15px/1 -apple-system,Arial,sans-serif;outline:2.5px solid #ff3b42;outline-offset:2px;border-radius:10px;animation:chipGlow 1.4s ease-in-out infinite}
      .chip-round{width:34px;height:34px;justify-content:center;border-radius:50%;background:#3a3a3c;color:#fff;font-weight:900;letter-spacing:1px}
      .chip-row{padding:8px 11px;background:#2c2c2e;color:#fff}
      .chip-blue{padding:7px 10px;background:#1c1c1e;color:#0a84ff;font-weight:800}
      .chip-icon{width:34px;height:34px;justify-content:center;background:#f2f2f7;color:#0a84ff}
      .chip-btn{padding:8px 14px;border-radius:16px;background:#1a73e8;color:#fff}
      @keyframes chipGlow{0%,100%{outline-color:#ff3b42}50%{outline-color:rgba(255,59,66,.3)}}
      @media (prefers-reduced-motion: reduce){.chip{animation:none}}
    `}</style>
    {kind === 'row' ? <>{I[a]}{b}</> : kind === 'icon' ? I[a] : a}
  </span>;
}
