'use client';

// A drawn iPhone (or Android phone) showing the real screen for each install
// step: Safari's bottom bar, the ••• menu, the share sheet, the Add screen.
// The button to press is outlined in red with a bouncing arrow and tap ripple,
// at the spot where it really is on the phone.

const ic = {
  share: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>,
  plus: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>,
  book: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/></svg>,
  star: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 3 1.1-6.2L3 9.7l6.2-.9z"/></svg>,
  copy: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>,
  tabs: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>,
  find: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>,
  list: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="7" cy="12" r="3"/><path d="M14 9h6M14 15h6"/></svg>,
  phone: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 9v6M9 12h6"/></svg>,
  more: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>,
  compass: <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>,
};
const URL_TEXT = 'superherosonstandby.com';

// The S.O.S. page behind Safari's buttons.
const Page = ({ dim }) => <div className={`pg${dim ? ' dim' : ''}`}>
  <b className="logo">S.O.S.</b><i/><i className="s"/><i className="s"/><span className="cta"/>
</div>;

// Safari's bottom bar on iPhone with iOS 26 (back, address, •••).
const Bar26 = ({ tapMore }) => <div className="bar26">
  <span className="circ">‹</span><span className="url">{URL_TEXT}</span>
  <span className={`circ${tapMore ? ' t' : ''}`} data-arrow="down">•••</span>
</div>;

// Safari's bottom bar on iPhone with iOS 18 and older (address above, buttons below).
const BarClassic = ({ tapShare }) => <div className="barc">
  <div className="url c">{URL_TEXT}</div>
  <div className="tools"><span>‹</span><span className="off">›</span><span className={`sh${tapShare ? ' t' : ''}`} data-arrow="down">{ic.share}</span><span>{ic.book}</span><span>{ic.tabs}</span></div>
</div>;

const ShareSheet = () => <div className="sheet">
  <div className="sh-head"><span className="appic"/><div><b>S.O.S.</b><small>{URL_TEXT}</small></div></div>
  <div className="apps"><i className="a1"/><i className="a2"/><i className="a3"/><i className="a4"/></div>
  <div className="rows">
    <div className="row">Copy{ic.copy}</div>
    <div className="row">Add to Reading List{ic.list}</div>
    <div className="row">Add Bookmark{ic.book}</div>
    <div className="row">Add to Favorites{ic.star}</div>
    <div className="row t" data-arrow="in-left"><b>Add to Home Screen</b>{ic.plus}</div>
  </div>
</div>;

// The share sheet as it first opens (iPhone Chrome, newer Safari): Add to Home Screen is hidden behind View More.
const ShareSheetMore = () => <div className="sheet">
  <div className="sh-head"><span className="appic"/><div><b>S.O.S.</b><small>{URL_TEXT}</small></div></div>
  <div className="apps"><i className="a1"/><i className="a2"/><i className="a3"/><i className="a4"/></div>
  <div className="acts"><span><i>{ic.copy}</i>Copy</span><span><i>{ic.phone}</i>Send</span><span><i>{ic.list}</i>Reading List</span><span><i className="circ t" data-arrow="down">{ic.more}</i><b>View More</b></span></div>
</div>;

const AddSheet = ({ web }) => <div className="addsheet">
  <div className="hdr"><span className="blue">Cancel</span><b>Add to Home Screen</b><span className="blue strong t" data-arrow="down-left">Add</span></div>
  <div className="appline"><span className="appic big"/><div><b>S.O.S.</b><small>{URL_TEXT}</small></div></div>
  {web && <div className="webapp">Open as Web App<span className="toggle"/></div>}
</div>;

export const SCREENS = {
  safari26_bar: () => <><Page/><Bar26 tapMore/></>,
  safari26_menu: () => <><Page dim/><div className="pop">
    <div className="row t" data-arrow="left"><b>Share</b>{ic.share}</div>
    <div className="row">Add to Bookmarks{ic.book}</div>
    <div className="row">Add to Favorites{ic.star}</div>
    <div className="row">Find on Page{ic.find}</div>
  </div><Bar26/></>,
  share_more: () => <><Page dim/><ShareSheetMore/></>,
  share_sheet: () => <><Page dim/><ShareSheet/></>,
  add26: () => <><Page dim/><AddSheet web/></>,
  safari_classic_bar: () => <><Page/><BarClassic tapShare/></>,
  add_classic: () => <><Page dim/><AddSheet/></>,
  chrome_ios_bar: () => <><div className="ctop"><span className="csh t" data-arrow="up">{ic.share}</span><span className="url">{URL_TEXT}</span></div><Page/><div className="cbot"><span>‹</span><span className="off">›</span><span>+</span><span>{ic.tabs}</span><span>•••</span></div></>,
  inapp_menu: () => <><div className="igtop"><span>✕</span><span className="url">{URL_TEXT}</span><span>•••</span></div><Page dim/><div className="sheet short"><div className="rows">
    <div className="row">Copy link{ic.copy}</div>
    <div className="row t" data-arrow="in-left"><b>Open in external browser</b>{ic.compass}</div>
  </div></div></>,
  android_bar: () => <><div className="atop"><span className="url">{URL_TEXT}</span><span className="box">1</span><span className="dots t" data-arrow="up">⋮</span></div><Page/></>,
  android_menu: () => <><div className="atop"><span className="url">{URL_TEXT}</span><span className="box">1</span><span className="dots">⋮</span></div><Page dim/><div className="amenu">
    <div className="row">New tab</div><div className="row">History</div><div className="row">Bookmarks</div>
    <div className="row t" data-arrow="left">{ic.phone}<b>Install app</b></div>
  </div></>,
  android_dialog: () => <><Page dim/><div className="adlg"><div className="adrow"><span className="appic big"/><div><b>Install app</b><small>S.O.S.</small></div></div><div className="abtns"><span>Cancel</span><span className="inst t" data-arrow="down-left">Install</span></div></div></>,
};

export default function SOSPhoneMock({ scene, width = 150 }) {
  const Screen = SCREENS[scene];
  if (!Screen) return null;
  const android = scene.startsWith('android');
  const scale = width / 196;
  return <div className="pm" style={{ width, height: Math.round(412 * scale) }} aria-hidden="true">
    <style jsx>{`
      .pm{position:relative;flex:0 0 auto}
      .dev{position:absolute;left:0;top:0;width:196px;height:412px;transform-origin:0 0;border-radius:34px;background:#000;padding:8px;box-shadow:inset 0 0 0 2px #3a3d44,0 10px 26px rgba(0,0,0,.5)}
      .dev.android{border-radius:26px}
      .scr{position:relative;width:180px;height:396px;border-radius:27px;overflow:hidden;background:#0d1117;font:500 8.5px/1.15 -apple-system,'SF Pro Text',Arial,sans-serif;color:#fff}
      .android .scr{border-radius:20px;font-family:Roboto,Arial,sans-serif}
      .island{position:absolute;z-index:9;left:50%;top:7px;width:56px;height:16px;margin-left:-28px;border-radius:10px;background:#000}
      .punch{position:absolute;z-index:9;left:50%;top:7px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#000}
      .stat{position:absolute;z-index:8;left:16px;right:14px;top:9px;display:flex;justify-content:space-between;font:700 8px/1 -apple-system,Arial}
      .home{position:absolute;z-index:9;left:50%;bottom:5px;width:62px;height:4px;margin-left:-31px;border-radius:3px;background:rgba(255,255,255,.75)}
      .scr :global(.pg){position:absolute;inset:0;padding:58px 14px 0;background:radial-gradient(circle at 50% 20%,#3a0f13,#0d1117 60%)}
      .scr :global(.pg.dim):after{content:'';position:absolute;inset:0;background:rgba(0,0,0,.45)}
      .scr :global(.logo){display:block;font:900 24px/1 Arial;color:#e3000b;letter-spacing:1px;margin-bottom:12px}
      .scr :global(.pg i){display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.2);margin:7px 0;width:85%}
      .scr :global(.pg i.s){width:60%}
      .scr :global(.cta){display:block;margin-top:16px;height:22px;border-radius:7px;background:#a3121a}
      .scr :global(.url){flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:center;font-size:8px}
      .scr :global(.bar26){position:absolute;z-index:3;left:8px;right:8px;bottom:18px;display:flex;align-items:center;gap:6px}
      .scr :global(.bar26 .url){height:30px;line-height:30px;border-radius:16px;background:rgba(58,58,60,.92);padding:0 8px}
      .scr :global(.circ){display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(58,58,60,.92);font-weight:900;font-size:10px;letter-spacing:.5px}
      .scr :global(.barc){position:absolute;z-index:3;left:0;right:0;bottom:0;padding:6px 8px 16px;background:#1c1c1e}
      .scr :global(.url.c){height:24px;line-height:24px;border-radius:8px;background:#2c2c2e}
      .scr :global(.tools){display:flex;justify-content:space-around;align-items:center;margin-top:7px;color:#0a84ff;font-size:13px}
      .scr :global(.tools .off){color:#555}
      .scr :global(.tools span){display:grid;place-items:center;width:22px;height:22px}
      .scr :global(.pop){position:absolute;z-index:4;right:8px;bottom:56px;width:128px;border-radius:12px;background:#2c2c2e;overflow:visible}
      .scr :global(.row){display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;border-top:1px solid rgba(255,255,255,.08)}
      .scr :global(.row:first-child){border-top:0}
      .scr :global(.sheet){position:absolute;z-index:4;left:0;right:0;bottom:0;height:250px;border-radius:14px 14px 0 0;background:#1c1c1e;padding:10px 8px 18px}
      .scr :global(.sheet.short){height:110px;padding-top:12px}
      .scr :global(.sh-head){display:flex;gap:7px;align-items:center;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.08)}
      .scr :global(.sh-head small),.scr :global(.appline small),.scr :global(.adrow small){display:block;color:#8e8e93;font-size:7px;margin-top:2px}
      .scr :global(.appic){width:22px;height:22px;border-radius:6px;background:#0d1117 url(/sos-app-icon-192.png) center/cover;flex:0 0 auto}
      .scr :global(.appic.big){width:30px;height:30px;border-radius:8px}
      .scr :global(.apps){display:flex;justify-content:space-around;padding:9px 0}
      .scr :global(.apps i){width:28px;height:28px;border-radius:50%}
      .scr :global(.a1){background:#0a84ff}.scr :global(.a2){background:#30d158}.scr :global(.a3){background:#409cff}.scr :global(.a4){background:#ffd60a}
      .scr :global(.acts){display:flex;justify-content:space-between;gap:4px;padding:10px 2px 0}
      .scr :global(.acts span){flex:1;display:grid;justify-items:center;gap:4px;font-size:7px;color:rgba(255,255,255,.8);text-align:center}
      .scr :global(.acts i){width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#3a3a3c;color:#fff}
      .scr :global(.acts b){color:#fff}
      .scr :global(.rows){border-radius:10px;background:#2c2c2e;overflow:visible}
      .scr :global(.addsheet){position:absolute;z-index:4;left:0;right:0;top:34px;bottom:0;border-radius:14px 14px 0 0;background:#1c1c1e;padding:0 10px}
      .scr :global(.hdr){display:flex;align-items:center;justify-content:space-between;gap:4px;padding:12px 0 10px;font-size:8px}
      .scr :global(.blue){color:#0a84ff}.scr :global(.strong){font-weight:800;font-size:9.5px;padding:2px 3px}
      .scr :global(.appline){display:flex;gap:8px;align-items:center;padding:9px;border-radius:10px;background:#2c2c2e}
      .scr :global(.webapp){display:flex;align-items:center;justify-content:space-between;margin-top:8px;padding:9px;border-radius:10px;background:#2c2c2e}
      .scr :global(.toggle){width:26px;height:15px;border-radius:8px;background:#34c759;position:relative}
      .scr :global(.toggle:after){content:'';position:absolute;right:2px;top:2px;width:11px;height:11px;border-radius:50%;background:#fff}
      .scr :global(.ctop),.scr :global(.igtop),.scr :global(.atop){position:absolute;z-index:3;left:0;right:0;top:26px;display:flex;align-items:center;gap:6px;padding:5px 8px;background:#1c1c1e}
      .scr :global(.ctop .url),.scr :global(.atop .url){height:24px;line-height:24px;border-radius:12px;background:#2c2c2e;padding:0 6px}
      .scr :global(.csh){display:grid;place-items:center;width:22px;height:22px;color:#fff}
      .scr :global(.cbot){position:absolute;z-index:3;left:0;right:0;bottom:0;display:flex;justify-content:space-around;padding:8px 6px 16px;background:#1c1c1e;font-size:12px}
      .scr :global(.cbot .off){color:#555}
      .scr :global(.igtop){justify-content:space-between;font-size:9px}
      .scr :global(.box){display:grid;place-items:center;width:15px;height:15px;border:1.5px solid #fff;border-radius:4px;font:800 7px/1 Arial}
      .scr :global(.dots){display:grid;place-items:center;width:20px;height:22px;font-size:15px;font-weight:900}
      .scr :global(.amenu){position:absolute;z-index:4;right:6px;top:30px;width:128px;border-radius:8px;background:#2d2f31;box-shadow:0 6px 18px rgba(0,0,0,.5);overflow:visible}
      .scr :global(.amenu .row){justify-content:flex-start;padding:9px 10px;border-top:0}
      .scr :global(.adlg){position:absolute;z-index:4;left:14px;right:14px;top:150px;border-radius:16px;background:#2d2f31;padding:12px}
      .scr :global(.adrow){display:flex;gap:8px;align-items:center}
      .scr :global(.abtns){display:flex;justify-content:flex-end;align-items:center;gap:12px;margin-top:12px;color:#8ab4f8;font-weight:700}
      .scr :global(.inst){background:#8ab4f8;color:#062e6f;padding:5px 10px;border-radius:12px}
      /* the button to press */
      .scr :global(.t){position:relative;z-index:6;outline:2.5px solid #ff3b42;outline-offset:1px;border-radius:8px;box-shadow:0 0 14px rgba(255,59,66,.8);animation:pmGlow 1.4s ease-in-out infinite}
      .scr :global(.circ.t){border-radius:50%}
      .scr :global(.t:after){content:'';position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px;border-radius:50%;background:rgba(255,59,66,.6);animation:pmTap 1.4s ease-out infinite;pointer-events:none}
      .scr :global(.t:before){position:absolute;z-index:7;color:#ff3b42;font:900 24px/1 Arial;text-shadow:0 0 6px #000,0 0 10px rgba(227,0,11,.9);pointer-events:none}
      .scr :global(.t[data-arrow='down']:before){content:'⬇';left:50%;bottom:calc(100% + 3px);margin-left:-10px;animation:pmDown .8s ease-in-out infinite}
      .scr :global(.t[data-arrow='up']:before){content:'⬆';left:50%;top:calc(100% + 3px);margin-left:-10px;animation:pmUp .8s ease-in-out infinite}
      .scr :global(.t[data-arrow='down-left']:before){content:'⬇';right:2px;bottom:calc(100% + 2px);animation:pmDown .8s ease-in-out infinite}
      .scr :global(.t[data-arrow='left']:before){content:'⬅';right:calc(100% + 3px);top:50%;margin-top:-12px;animation:pmLeft .8s ease-in-out infinite}
      .scr :global(.t[data-arrow='in-left']:before){content:'⬅';right:22px;top:50%;margin-top:-12px;animation:pmLeft .8s ease-in-out infinite}
      @keyframes pmGlow{0%,100%{outline-color:#ff3b42}50%{outline-color:rgba(255,59,66,.35)}}
      @keyframes pmTap{0%,40%{transform:scale(.2);opacity:0}55%{opacity:1}100%{transform:scale(3);opacity:0}}
      @keyframes pmDown{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}
      @keyframes pmUp{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
      @keyframes pmLeft{0%,100%{transform:translateX(0)}50%{transform:translateX(-4px)}}
      @media (prefers-reduced-motion: reduce){.scr :global(.t),.scr :global(.t:after),.scr :global(.t:before){animation:none!important}}
    `}</style>
    <div className={`dev${android ? ' android' : ''}`} style={{ transform: `scale(${scale})` }}>
      <div className="scr">
        {android ? <span className="punch"/> : <span className="island"/>}
        <div className="stat"><span>9:41</span><span>{android ? '▾ ▮' : '▮▮▮ ▭'}</span></div>
        <Screen/>
        {!android && <span className="home"/>}
      </div>
    </div>
  </div>;
}
