/* The phone layout for the Kollective pages (Dec 28 2026): a top bar with Back, a bar along the bottom, a list that slides
   up to switch, and panels that fold. Used by the teammate pages, the older team page and Dr. Dorsey's live page. It holds
   no data. Computers keep the wide layout and only use the part that makes the browser's Back button work. */
(function () {
"use strict";
const mq = window.matchMedia("(max-width:820px),(max-width:960px) and (max-height:480px) and (pointer:coarse)");
const root = document.documentElement, on = () => mq.matches;
const mark = () => root.classList.toggle("ph", on()); mark();
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const P = {
  back: "M15 5l-7 7 7 7", down: "M6 9l6 6 6-6", x: "M6 6l12 12M18 6L6 18",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  people: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.4-4 3-6 6.500-6s6.100 2 6.500 6M16 4.500a3.300 3.300 0 010 6.300M18 14.500c2 .8 3.200 2.700 3.500 5.500",
  chart: "M5 20v-7M12 20V5M19 20v-10", check: "M8 4h8v3H8zM8 5.500H5V21h14V5.500h-3M9 14l2.300 2.300L15.500 12", more: "M5 12h.01M12 12h.01M19 12h.01",
  cal: "M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4", book: "M5 4h10a4 4 0 014 4v12H9a4 4 0 01-4-4zM9 9h6M9 13h6", share: "M12 15V4M8 7.500L12 4l4 3.500M5 13v7h14v-7", link: "M10 14a4 4 0 005.700 0l3-3A4 4 0 0013 5.300l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1",
  phone: "M6 3.500h3l1.500 4.500-2 1.500a12 12 0 006 6l1.500-2 4.500 1.500v3c0 1.200-1 2-2.200 2C10.500 19.500 4.500 13.500 4 5.700 4 4.500 4.800 3.500 6 3.500z", star: "M12 4l2.400 5.200 5.600.6-4.200 3.800 1.200 5.600-5-2.900-5 2.900 1.200-5.600L4 9.800l5.600-.6z", pen: "M5 19l1-4L16 5l3 3L9 18z", mail: "M4 6h16v12H4zM4 7l8 6 8-6", chat: "M4 5h16v11H10l-4.500 4v-4H4zM8 9.500h8M8 12.500h5", image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.500 9h.01", target: "M12 20a8 8 0 100-16 8 8 0 000 16zM12 15a3 3 0 100-6 3 3 0 000 6z", flag: "M6 21V4h11l-2 4 2 4H6"
};
const ico = (n, s) => `<svg width="${s || 24}" height="${s || 24}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === "more" ? 3.4 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.star}"/></svg>`;

const css = document.createElement("style");
css.textContent = `
.kp-bar,.kp-dock,.kp-only{display:none}
.kp-sheet{position:fixed;inset:0;z-index:60;display:grid;align-items:end;background:rgba(0,0,0,.62)}
.kp-sheet>div{background:#10141c;border:1px solid var(--line2,#2e3746);border-bottom:0;border-radius:20px 20px 0 0;max-height:86vh;max-height:86dvh;display:grid;grid-template-rows:auto minmax(0,1fr);width:100%;max-width:720px;margin:0 auto}
.kp-sheet header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 12px 8px 18px}.kp-sheet h2{margin:0;font-size:20px;font-weight:800;color:var(--ink,#f4f6fa)}
.kp-x{width:46px;height:46px;border:0;border-radius:12px;background:var(--panel3,#1b2130);color:var(--ink,#f4f6fa);display:grid;place-items:center;cursor:pointer}
.kp-list{overflow:auto;overscroll-behavior:contain;padding:4px 14px calc(18px + env(safe-area-inset-bottom,0px));display:grid;gap:8px;align-content:start}
.kp-list h3{margin:10px 4px 0;font-size:14px;font-weight:700;color:var(--mute,#a1aabb)}
.kp-i{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;min-height:58px;padding:9px 14px;text-align:left;border:1px solid var(--line,#232a37);border-left:5px solid var(--c,#f2b93b);border-radius:13px;background:var(--panel2,#151922);color:var(--ink,#f4f6fa);font:inherit;cursor:pointer;text-decoration:none}
.kp-i b{display:block;font-size:17px;line-height:1.25;font-weight:700}.kp-i small{display:block;font-size:13.5px;color:var(--mute,#a1aabb);margin-top:1px}.kp-i .kp-ic{color:var(--c,#f2b93b);display:grid}.kp-i em{font-style:normal;font-size:13px;font-weight:700;color:#ffb4b4}
.kp-i.on{background:color-mix(in srgb,var(--c,#f2b93b) 20%,var(--panel2,#151922));border-color:var(--c,#f2b93b)}
.ph .kp-only{display:grid}
.ph .kp-off{display:none!important}
.ph.kp-live body{padding-top:calc(58px + env(safe-area-inset-top,0px))}
.ph .kp-bar{position:fixed;left:0;right:0;top:0;z-index:40;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;align-items:center;min-height:58px;padding:env(safe-area-inset-top,0px) 8px 0;background:#0b0e14;border-bottom:1px solid var(--line,#232a37);box-shadow:inset 0 -3px 0 -1px var(--c,#f2b93b)}
.kp-back{display:inline-flex;align-items:center;gap:1px;min-height:46px;padding:0 10px 0 4px;border:0;background:none;color:var(--ink,#f4f6fa);font-family:inherit;font-weight:700;font-size:16px;line-height:1;border-radius:11px;cursor:pointer}
.kp-home{width:42px;height:46px;display:grid;place-items:center;margin-left:4px}.kp-home img{width:34px;height:40px;object-fit:contain}
.kp-t{display:flex;align-items:center;gap:6px;min-height:46px;min-width:0;border:0;background:none;color:var(--ink,#f4f6fa);font:inherit;text-align:left;padding:0 4px;border-radius:11px;cursor:pointer}
.kp-t>span{min-width:0}.kp-t small{display:block;font-size:13px;line-height:1.2;font-weight:650;color:color-mix(in srgb,var(--c,#f2b93b) 68%,#fff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kp-t b{display:block;font-size:18.5px;line-height:1.2;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kp-t svg{flex:none;color:var(--mute,#a1aabb)}
.kp-r{display:flex;align-items:center;gap:4px}.kp-act{min-height:44px;padding:0 13px;border-radius:11px;border:1px solid var(--line2,#2e3746);background:var(--panel2,#151922);color:var(--ink,#f4f6fa);font-family:inherit;font-weight:650;font-size:14.5px;line-height:1;cursor:pointer}
.ph .kp-dock{position:fixed;left:0;right:0;bottom:0;z-index:40;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px;padding:5px 5px calc(5px + env(safe-area-inset-bottom,0px));background:#0b0e14;border-top:1px solid var(--line2,#2e3746)}
.kp-dock button{position:relative;display:grid;justify-items:center;align-content:center;gap:3px;min-height:56px;padding:4px 2px;border:0;border-radius:13px;background:none;color:var(--mute,#a1aabb);font-family:inherit;font-weight:650;font-size:13px;line-height:1.1;cursor:pointer}
.kp-dock button.on{color:#fff;background:color-mix(in srgb,var(--c,#f2b93b) 26%,transparent)}.kp-dock button.on svg{color:var(--c,#f2b93b)}
.kp-dock i{font-style:normal;position:absolute;top:3px;left:calc(50% + 7px);min-width:19px;height:19px;padding:0 5px;border-radius:99px;background:#ef4444;color:#fff;font-family:inherit;font-weight:800;font-size:12px;line-height:19px;text-align:center}
.ph.kp-typing .kp-dock,.ph.kc-in .kp-dock{display:none}
.ph .wrap{padding:12px 12px calc(92px + env(safe-area-inset-bottom,0px))!important;gap:12px}
.ph .tabs{top:calc(58px + env(safe-area-inset-top,0px))}
.ph .toast{bottom:calc(84px + env(safe-area-inset-bottom,0px))}
.ph .kp-f>h2{position:relative;cursor:pointer;min-height:36px;margin-bottom:0;padding-right:30px;justify-content:flex-start}.ph .kp-f>h2>span:first-child{flex:1 1 auto;max-width:100%}.ph .kp-f>h2::after{content:"";position:absolute;right:5px;top:15px;width:10px;height:10px;border-right:2.5px solid var(--mute,#a1aabb);border-bottom:2.5px solid var(--mute,#a1aabb);transform:rotate(-135deg)}
.ph .kp-f.kp-shut>h2::after{top:9px;transform:rotate(45deg)}.ph .kp-f.kp-shut>*:not(h2){display:none!important}
.kp-hero{grid-template-columns:auto minmax(0,1fr);gap:4px 13px;align-items:center;border:1px solid color-mix(in srgb,var(--c) 50%,transparent);background:linear-gradient(120deg,color-mix(in srgb,var(--c) 30%,transparent),color-mix(in srgb,var(--c) 5%,transparent) 75%);border-radius:16px;padding:13px 14px}
.kp-hero .logo{width:54px;height:54px;border-radius:13px;background:#0b0b0f;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);display:grid;place-items:center;overflow:hidden}.kp-hero .logo img{width:100%;height:100%;object-fit:contain}
.kp-hero h1{margin:0;font-size:25px;line-height:1.12;font-weight:800;letter-spacing:-.02em;color:color-mix(in srgb,var(--c) 45%,#fff);overflow-wrap:anywhere}.kp-hero p{margin:2px 0 0;font-size:14.5px;line-height:1.35;color:var(--ink,#f4f6fa)}
.kp-prog{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;font-size:13.5px;font-weight:650;margin-top:8px}.kp-prog div{height:8px;border-radius:99px;background:rgba(255,255,255,.13);overflow:hidden}.kp-prog div i{display:block;height:100%;border-radius:99px;background:var(--c)}
.kp-hero #sync{grid-column:1/-1;font-size:13px;color:#7fe0b5;margin-top:3px}.kp-hero #sync.bad{color:#ffb4b4}
.ph .kb-days{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;overflow:visible}.ph .kb-day{padding:8px 7px;min-height:54px}.ph .kb-day b{font-size:13.5px}.ph .kb-day small{white-space:normal}
.ph .kb-b button,.ph .kb-b a,.ph .btn,.ph .opt{min-height:46px}
.ph .kb-row{flex-wrap:wrap}.ph .kb-row>span{flex:1 1 170px}
@media (max-width:350px){.kp-dock button{font-size:12px}.kp-t b{font-size:17px}}
@media (prefers-reduced-motion:no-preference){.ph .kp-sheet>div{animation:kpup .18s ease-out}}@keyframes kpup{from{transform:translateY(36px);opacity:.4}to{transform:none;opacity:1}}`;
document.head.appendChild(css);

/* ---------- Back ----------
   Every screen someone opens is one step, so the phone's Back (button or swipe) and the Back on the page both return to the
   last screen, at the spot they left. `local` is for Dr. Dorsey's view-only frame: those steps stay inside the frame. */
let sheet = null, before = null;
const shut = () => { if (!sheet) return; sheet.remove(); sheet = null; root.style.overflow = ""; if (before && before.isConnected) before.focus({ preventScroll: true }); before = null; };
function nav(o) {
  const local = () => !!(o.local && o.local()), stack = [];
  let n = 0, started = false; // a page that never opened (his live page, a bad link) must not answer Back
  const url = () => "#" + o.hash(), at = () => ({ kp: n, s: o.get(), y: window.scrollY });
  const to = y => { window.scrollTo(0, y); if (y && window.scrollY < y - 4) { let k = 0; const t = setInterval(() => { window.scrollTo(0, y); if (++k > 12 || window.scrollY >= y - 4) clearInterval(t); }, 120); addEventListener("touchstart", () => clearInterval(t), { once: true, passive: true }); } };
  try { history.scrollRestoration = "manual"; } catch (_) {}
  const me = {
    start() { started = true; root.classList.add("kp-live"); if (local()) return; const s = history.state; n = s && s.kp ? s.kp : 0; history.replaceState(Object.assign(at(), { y: 0 }), "", url()); if (s && s.y) to(s.y); },
    deep: () => n > 0,
    // Opens a screen. From the slide-up list the new screen takes the list's place, so Back never reopens the list.
    go(change) {
      const was = JSON.stringify(o.get()), from = sheet ? "sheet" : "";
      if (local()) { if (!from) stack.push(at()); shut(); change(); if (JSON.stringify(o.get()) === was) { if (!from) stack.pop(); else { n--; stack.pop(); } o.draw(); return; } if (!from) n++; o.draw(); window.scrollTo(0, 0); return; }
      if (from) { shut(); change(); if (JSON.stringify(o.get()) === was) { history.back(); return; } history.replaceState(Object.assign(at(), { y: 0 }), "", url()); o.draw(); window.scrollTo(0, 0); return; }
      const y = window.scrollY; history.replaceState(at(), "", url()); change();
      if (JSON.stringify(o.get()) === was) { o.draw(); window.scrollTo(0, 0); return; }
      n++; history.pushState(Object.assign(at(), { y: 0 }), "", url()); o.draw(); window.scrollTo(0, on() || !o.top ? 0 : o.top(y));
    },
    back() {
      if (local() && stack.length) { const e = stack.pop(); n = e.kp; if (sheet) { shut(); return; } o.set(e.s); o.draw(); to(e.y); return; }
      if (!local() && n > 0) { history.back(); return; }
      o.up(); if (!local()) history.replaceState(Object.assign(at(), { y: 0 }), "", url()); o.draw(); window.scrollTo(0, 0);
    },
    sheet(title, html) {
      const swap = !!sheet; if (swap) sheet.remove(); else before = document.activeElement;
      if (swap) { /* one list replaced by another: still one step */ } else if (local()) { stack.push(at()); n++; } else { history.replaceState(at(), "", url()); n++; history.pushState(Object.assign(at(), { sheet: 1 }), "", url()); }
      sheet = document.createElement("div"); sheet.className = "kp-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", title);
      sheet.innerHTML = `<div><header><h2>${esc(title)}</h2><button type="button" class="kp-x" data-kpx aria-label="Close">${ico("x")}</button></header><div class="kp-list">${html}</div></div>`;
      sheet.addEventListener("click", e => { if (e.target === sheet || e.target.closest("[data-kpx]")) { e.stopPropagation(); me.back(); } });
      (o.host || document.body).appendChild(sheet); root.style.overflow = "hidden"; const c = sheet.querySelector(".kp-i.on"); if (c) c.scrollIntoView({ block: "nearest" }); sheet.querySelector(".kp-x").focus({ preventScroll: true });
    },
    here: () => location.hash === url()
  };
  window.addEventListener("popstate", e => {
    if (!started || local() || !e.state || e.state.kp == null) return;
    n = e.state.kp; if (sheet) { shut(); return; }
    o.set(e.state.s); o.draw(); to(e.state.y || 0);
  });
  document.addEventListener("keydown", e => { if (!sheet) return; if (e.key === "Escape") { e.preventDefault(); me.back(); } if (e.key === "Tab") { const f = [...sheet.querySelectorAll("button,a")], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } });
  const flip = () => { mark(); if (!started) return; if (!on() && sheet) me.back(); o.draw(); };
  if (mq.addEventListener) mq.addEventListener("change", flip); else mq.addListener(flip);
  return me;
}

/* ---------- pieces ---------- */
const item = x => `<button type="button" class="kp-i ${x.on ? "on" : ""}" ${x.on ? 'aria-current="true"' : ""} ${x.a} style="--c:${x.c || "#f2b93b"}"><span class="kp-ic">${x.i ? ico(x.i) : ""}</span><span><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</span>${x.n ? `<em>${esc(x.n)}</em>` : "<span></span>"}</button>`;
const bar = x => `<header class="kp-bar" style="--c:${x.c || "#f2b93b"}">${x.back ? `<button type="button" class="kp-back" data-kpback>${ico("back")}Back</button>` : `<span class="kp-home">${x.logo ? `<img src="${x.logo}" alt="">` : ""}</span>`}${x.pick ? `<button type="button" class="kp-t" ${x.pick} aria-haspopup="dialog"><span><small>${esc(x.k)}</small><b>${esc(x.t)}</b></span>${ico("down", 20)}</button>` : `<div class="kp-t" style="cursor:default"><span><small>${esc(x.k)}</small><b>${esc(x.t)}</b></span></div>`}<div class="kp-r">${x.right || ""}</div></header>`;
const dock = l => `<nav class="kp-dock" aria-label="Main menu">${l.map(x => `<button type="button" class="${x.on ? "on" : ""}" ${x.on ? 'aria-current="page"' : ""} ${x.a} style="--c:${x.c || "#f2b93b"}">${ico(x.i)}<span>${esc(x.t)}</span>${x.n ? `<i>${esc(x.n)}</i>` : ""}</button>`).join("")}</nav>`;
const hero = x => `<section class="kp-only kp-hero" style="--c:${x.c}"><div class="logo">${x.logo}</div><div><h1>${esc(x.t)}</h1><p>${x.s}</p></div>${x.p ? `<div class="kp-prog"><div><i style="width:${x.p[0]}%"></i></div><span>${esc(x.p[1])}</span></div>` : ""}${x.sync ? '<span id="sync"></span>' : ""}</section>`;

/* Panels fold on a phone. What someone opened or closed stays that way while the page is open. */
const FOLD = {};
function fold(box, key, opened) {
  if (!box || !on()) return;
  let i = 0;
  box.querySelectorAll(".pn,.kb-pn").forEach(s => {
    if (s.parentElement.closest(".pn,.kb-pn")) return;
    const h = s.querySelector(":scope>h2"); if (!h) return;
    const t = h.firstElementChild ? h.firstElementChild.textContent : h.textContent, id = key + "|" + t, def = opened(s.id, t, i++);
    const is = id in FOLD ? FOLD[id] : def;
    s.classList.add("kp-f"); s.classList.toggle("kp-shut", !is); s.dataset.kpf = id;
    h.setAttribute("role", "button"); h.tabIndex = 0; h.setAttribute("aria-expanded", String(is));
  });
}
const flipFold = h => { const s = h.parentElement, open = s.classList.contains("kp-shut"); s.classList.toggle("kp-shut", !open); h.setAttribute("aria-expanded", String(open)); FOLD[s.dataset.kpf] = open; };
document.addEventListener("click", e => { const h = on() && e.target.closest(".kp-f>h2"); if (h) flipFold(h); });
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".kp-f>h2")) { e.preventDefault(); flipFold(e.target); } });

/* Half-written reports stay put when the page redraws or someone looks at another screen and comes back. */
const DR = {}; let keyOf = null;
const drafts = (ids, key) => { keyOf = id => ids.includes(id) ? key(id) : ""; return {
  put() { ids.forEach(id => { const e = document.getElementById(id), k = key(id); if (e && k in DR && e.value !== DR[k]) e.value = DR[k]; }); },
  drop(re) { Object.keys(DR).forEach(k => { if (re.test(k)) delete DR[k]; }); }
}; };
document.addEventListener("input", e => { const k = keyOf && e.target.id && keyOf(e.target.id); if (k) DR[k] = e.target.value; });
const types = e => /^(TEXTAREA|SELECT)$/.test(e.tagName) || (e.tagName === "INPUT" && !/checkbox|radio|button|file|date/.test(e.type));
document.addEventListener("focusin", e => root.classList.toggle("kp-typing", types(e.target)));
document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement || !types(document.activeElement)) root.classList.remove("kp-typing"); }, 60));

window.KPhone = { on, nav, bar, dock, hero, item, ico, fold, drafts, close: shut };
})();
