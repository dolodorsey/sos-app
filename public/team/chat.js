/* Team chat (Dec 31 2026): one room per company, plus private messages. Shared by the teammate pages, the older team pages,
   Dr. Dorsey's live page and his command center. It holds no data: `o.api(action, data)` asks the server, and the server
   only answers for the rooms that person is in. The page keeps which room is open, so Back works like everywhere else. */
(function () {
"use strict";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const css = document.createElement("style");
css.textContent = `
.kchat{--c:#22d3ee;display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:12px;height:calc(100vh - 210px);height:calc(100dvh - 210px);min-height:440px;color:var(--ink,#f4f6fa);font-family:inherit}
.kchat *{box-sizing:border-box}.kchat button{font-family:inherit}
.kc-l,.kc-r{background:var(--panel,#10141c);border:1px solid var(--line,#232a37);border-radius:16px;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.kc-l{border-top:4px solid #22d3ee}.kc-r{border-top:4px solid var(--c)}
.kc-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:12px 12px 8px}.kc-seg button{min-height:46px;border-radius:11px;border:1px solid var(--line2,#2e3746);background:var(--panel2,#151922);color:var(--ink,#f4f6fa);font-weight:700;font-size:16px;cursor:pointer}.kc-seg button.on{background:#22d3ee;border-color:#22d3ee;color:#04222a}
.kc-f{padding:0 12px 8px}.kc-f input{width:100%;min-height:46px;border-radius:11px;border:1px solid var(--line2,#2e3746);background:#0a0c10;color:#f4f6fa;font:inherit;font-size:16px;padding:0 13px}
.kc-li{overflow:auto;overscroll-behavior:contain;flex:1;padding:0 8px 12px;-webkit-overflow-scrolling:touch}
.kchat .kc-li h3{margin:14px 6px 6px;font-size:14.5px;font-weight:750;color:#67e8f9}
.kc-i{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:11px;align-items:center;width:100%;min-height:62px;padding:8px 10px;border:0;border-radius:12px;background:none;color:inherit;text-align:left;cursor:pointer}
.kc-i:hover{background:var(--panel2,#151922)}.kc-i.on{background:color-mix(in srgb,var(--c) 20%,var(--panel2,#151922))}
.kc-a{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-weight:800;font-size:14.5px;background:color-mix(in srgb,var(--c) 24%,#0b0e14);color:color-mix(in srgb,var(--c) 50%,#fff);border:1px solid color-mix(in srgb,var(--c) 50%,transparent)}.kc-a.p{border-radius:50%}
.kc-i b{display:block;font-size:16.5px;line-height:1.25;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kc-i small{display:block;font-size:14px;line-height:1.35;color:var(--mute,#a1aabb);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kc-i.new b{color:#fff}.kc-i.new small{color:#e5e9f1;font-weight:600}
.kc-m{display:grid;justify-items:end;gap:4px;font-size:13px;color:var(--mute,#a1aabb)}.kc-m i,i.kc-n{font-style:normal;min-width:21px;height:21px;padding:0 6px;border-radius:99px;background:#ef4444;color:#fff;font-weight:800;font-size:12.5px;line-height:21px;text-align:center}
.kc-h{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid var(--line,#232a37)}.kc-h h2{margin:0;font-size:19px;line-height:1.2;font-weight:800;color:color-mix(in srgb,var(--c) 45%,#fff)}.kc-h small{display:block;font-size:14px;color:var(--mute,#a1aabb);margin-top:1px}
.kc-h>div:nth-child(2){flex:1;min-width:0}.kc-w{min-height:44px;padding:0 13px;border-radius:11px;border:1px solid var(--line2,#2e3746);background:var(--panel2,#151922);color:var(--ink,#f4f6fa);font-weight:650;font-size:14.5px;cursor:pointer;white-space:nowrap}
.kc-who{padding:10px 14px;border-bottom:1px solid var(--line,#232a37);font-size:15px;line-height:1.5;max-height:30%;overflow:auto;color:#dfe4ec}
.kc-ms{flex:1;overflow:auto;overscroll-behavior:contain;padding:12px 14px;display:flex;flex-direction:column;gap:3px;-webkit-overflow-scrolling:touch}
.kc-ms>:first-child{margin-top:auto}
.kc-d{align-self:center;font-size:13.5px;font-weight:650;color:var(--mute,#a1aabb);padding:12px 0 6px}
.kc-b{max-width:min(82%,620px);align-self:flex-start;display:grid;gap:2px;margin-top:2px}.kc-b.s{margin-top:9px}.kc-b.me{align-self:flex-end;justify-items:end}
.kc-b>span{font-size:13.5px;font-weight:650;color:color-mix(in srgb,var(--c) 45%,#fff);padding:0 4px}
.kc-b p{margin:0;padding:9px 13px;border-radius:16px;background:var(--panel3,#1f2634);font-size:16.5px;line-height:1.42;white-space:pre-wrap;overflow-wrap:anywhere;color:#f4f6fa}.kc-b.me p{background:#0e7490;cursor:pointer}.kc-b p a{color:#a5f3fc;text-decoration:underline}
.kc-b.x p{background:none;border:1px dashed var(--line2,#2e3746);color:var(--mute,#a1aabb);font-size:15px;cursor:default}
.kc-b small{font-size:13px;color:var(--mute,#a1aabb);padding:0 4px}.kc-b.bad small{color:#ffb4b4}.kc-b button{min-height:44px;padding:0 14px;border-radius:11px;border:1px solid var(--line2,#2e3746);background:var(--panel2,#151922);color:var(--ink,#f4f6fa);font-weight:650;font-size:14.5px;cursor:pointer}
.kc-c{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line,#232a37);background:var(--panel,#10141c)}
.kc-c textarea{width:100%;min-height:48px;max-height:140px;resize:none;border-radius:14px;border:1px solid var(--line2,#2e3746);background:#0a0c10;color:#f4f6fa;font:inherit;font-size:16.5px;line-height:1.4;padding:11px 14px;display:block}
.kc-c button{min-height:48px;padding:0 18px;border:0;border-radius:14px;background:#22d3ee;color:#04222a;font-weight:800;font-size:16.5px;cursor:pointer}
.kc-0{margin:auto;padding:26px 18px;text-align:center;color:var(--mute,#a1aabb);font-size:16px;line-height:1.5;max-width:420px}.kc-0 b{display:block;color:var(--ink,#f4f6fa);font-size:18px;margin-bottom:4px}.kc-0 button{margin-top:12px}
.kc-note{padding:10px 14px 12px;border-top:1px solid var(--line,#232a37);font-size:13.5px;line-height:1.4;color:var(--mute,#a1aabb)}
.kc-tx{flex:none;max-height:62%;overflow:auto;margin:0 12px 8px;border:1px solid var(--line2,#2e3746);border-radius:12px;background:var(--panel2,#151922);font-size:14.5px;line-height:1.4;color:#dfe4ec}.kc-tx[hidden]{display:none}
.kc-tx>button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:46px;padding:6px 12px;border:0;background:none;color:inherit;font-size:14.5px;font-weight:650;text-align:left;cursor:pointer}.kc-tx>button span{flex:1;min-width:0}.kc-tx>button em{flex:none;font-style:normal;color:#67e8f9;white-space:nowrap}.kc-tx.bad>button span{color:#ffd0d0}
.kc-tp{padding:0 12px 12px;display:grid;gap:9px}.kc-tp p{margin:0}.kc-tp p b{color:#fff}.kc-tp a{color:#67e8f9;font-weight:650}.kc-tp form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.kc-tp input{min-width:0;width:100%;min-height:46px;border-radius:11px;border:1px solid var(--line2,#2e3746);background:#0a0c10;color:#f4f6fa;font:inherit;font-size:16px;padding:0 13px}.kc-tp .kc-w{justify-self:start}.kc-tp .kc-go2{background:#22d3ee;border-color:#22d3ee;color:#04222a}.kc-tp .kc-te{color:#ffb4b4}
.kc-off{background:#3b1d1d;color:#ffd0d0;font-size:14.5px;padding:8px 14px}
.kchat button:focus-visible,.kchat textarea:focus-visible,.kchat input:focus-visible{outline:2px solid #67e8f9;outline-offset:2px}
.kc-go{position:relative}.kp-act.kc-go{display:inline-flex;align-items:center;gap:6px;padding:0 11px 0 9px}.kc-go i.kc-n{position:absolute;top:-7px;right:-6px}.kp-dock .kc-go i.kc-n{top:3px;right:auto;left:calc(50% + 7px)}.tab.kc-go i.kc-n,.cob.kc-go i.kc-n{top:6px;right:8px}
.kchat.one{display:block;height:auto;min-height:0}.kchat.one .kc-l{border-radius:16px}.kchat.one .kc-li{overflow:visible}.kchat.one .kc-tx{max-height:none}
.kchat.one.in .kc-l,.kchat.one:not(.in) .kc-r{display:none}
.kchat.one.in .kc-r{position:fixed;left:0;right:0;top:max(calc(58px + env(safe-area-inset-top,0px)),var(--kct,0px));bottom:var(--kcb,0px);z-index:45;border:0;border-radius:0;background:var(--bg,#0b0e14)}
.kchat.one.in .kc-h{padding:9px 14px}.kchat.one.in .kc-h .kc-a,.kchat.one.in .kc-h h2{display:none}
@media (max-width:360px){.kc-b{max-width:90%}.kc-c button{padding:0 13px}}`;
document.head.appendChild(css);

const TZ = "America/New_York", day = t => new Date(t).toLocaleDateString("en-CA", { timeZone: TZ }), hour = t => new Date(t).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const dayName = t => { const d = day(t); return d === day(Date.now()) ? "Today" : d === day(Date.now() - 864e5) ? "Yesterday" : new Date(t).toLocaleDateString("en-US", { timeZone: TZ, weekday: "long", month: "short", day: "numeric" }); };
const when = t => day(t) === day(Date.now()) ? hour(t) : day(t) === day(Date.now() - 864e5) ? "Yesterday" : new Date(t).toLocaleDateString("en-US", { timeZone: TZ, month: "short", day: "numeric" });
const mono = n => { const w = String(n).replace(/[^A-Za-z0-9 &]/g, "").split(/[\s&]+/).filter(Boolean); return (w.length === 1 && /^[A-Z]{3,}$/.test(w[0]) ? w[0].slice(0, 3) : w.length > 1 ? w.slice(0, 2).map(x => x[0]).join("") : (w[0] || "?").slice(0, 2)).toUpperCase(); };
const HUES = ["#f472b6", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa", "#fb923c", "#2dd4bf", "#f87171", "#a3e635", "#38bdf8"], hue = s => HUES[[...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length];
const text = s => esc(s).replace(/(https?:\/\/|www\.)[^\s<]+/g, u => { const cut = (u.match(/(?:[.,!?;:)]|&quot;|&#39;|&gt;)+$/) || [""])[0], x = cut ? u.slice(0, -cut.length) : u; return `<a href="${x.startsWith("www.") ? "https://" + x : x}" target="_blank" rel="noreferrer noopener">${x}</a>${cut}`; });
const some = n => n > 99 ? "99+" : n;

window.KChat = function (o) {
  const host = document.createElement("div"); host.className = "kchat"; host.setAttribute("aria-label", "Team chat");
  const R = {}, DRAFT = {}; // what each open room holds, and half-written messages
  let txo = false, txe = "", H = null, err = "", none = "", asked = "", seg = "chats", q = "", pick = 0, who = false, t = 0, busy = false, last = Date.now(), title = "", shown = "";
  const one = () => o.phone && o.phone(), color = r => r.kind === "co" ? (o.color && o.color(r.key)) || hue(r.key) : r.pid === "owner" ? "#f2b93b" : hue(r.pid);
  const rooms = () => (H && H.rooms) || [], find = x => String(x).startsWith("key:") ? rooms().find(r => r.key === x.slice(4)) : rooms().find(r => r.room === x), cur = () => asked && find(asked);
  const room = id => R[id] || (R[id] = { m: [], wait: [], more: false, got: false });
  const alive = () => host.isConnected && host.getClientRects().length > 0; // really on screen, so hidden chats are never marked read

  /* ---------- asking the server ---------- */
  async function home() { const h = await o.api("home", {}); H = h; none = ""; const c = cur(); if (c && alive() && !document.hidden) c.unread = 0; badge(); }
  function put(r, list, gone) {
    const have = new Set(r.m.map(x => x.id)); let fresh = false;
    list.forEach(x => { if (!have.has(x.id)) { r.m.push(x); fresh = true; } });
    if (fresh) r.m.sort((a, b) => a.id - b.id);
    (gone || []).forEach(id => { const x = r.m.find(m => m.id === id); if (x && !x.gone) { x.gone = true; delete x.text; fresh = true; } });
    return fresh;
  }
  async function pull(id) {
    const r = room(id), tail = r.m.length ? r.m[r.m.length - 1].id : 0, a = await o.api("open", r.got ? { room: id, after: tail } : { room: id });
    const first = !r.got; if (first) { r.more = a.more; r.got = true; }
    const fresh = put(r, a.messages, a.gone), h = rooms().find(x => x.room === id), z = a.messages[a.messages.length - 1];
    if (h) { h.unread = 0; if (z && !z.gone) h.last = { id: z.id, at: z.at, mine: z.mine, name: z.name, text: z.text }; }
    if (z) last = Date.now(); badge(); return fresh || first;
  }
  async function tick() {
    clearTimeout(t); if (busy) return; busy = true; const was = err; let draw = false;
    try {
      const open = alive() && !document.hidden, c = cur();
      if (!H || !open || !c || Date.now() - pick > 20000) { pick = Date.now(); const s = JSON.stringify(H); await home(); draw = s !== JSON.stringify(H); }
      const c2 = cur(); if (open && c2 && await pull(c2.room)) draw = true;
      err = "";
    } catch (e) { if (e.code === "none") none = e.message; else err = e.message || "Chat could not load."; }
    busy = false; if (alive() && (draw || was !== err || none)) paint();
    if (none) return; const idle = Date.now() - last;
    t = setTimeout(tick, document.hidden ? 120000 : err ? 8000 : !alive() ? 60000 : cur() ? (idle > 180000 ? 10000 : 3500) : 10000);
  }
  const soon = () => { clearTimeout(t); t = setTimeout(tick, busy ? 300 : 0); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && started) soon(); });
  window.addEventListener("online", () => started && soon());

  /* ---------- the count on every Chat button and the browser tab ---------- */
  const count = () => rooms().reduce((a, r) => a + (r.unread || 0), 0);
  function badge() {
    const n = count();
    document.querySelectorAll("[data-chat]").forEach(b => { let i = b.querySelector("i.kc-n"); b.classList.add("kc-go"); if (!n) { if (i) i.remove(); return; } if (!i) { i = document.createElement("i"); i.className = "kc-n"; b.appendChild(i); } i.textContent = some(n); i.setAttribute("aria-label", n + " new"); });
    const plain = document.title.replace(/^\(\d+\+?\) /, ""); document.title = n ? "(" + some(n) + ") " + plain : plain; if (o.badge) o.badge(n);
  }

  /* ---------- drawing ---------- */
  const line = r => r.last ? (r.last.mine ? "You: " : r.kind === "co" ? r.last.name + ": " : "") + r.last.text.replace(/\s+/g, " ") : r.kind === "co" ? ((r.people || []).length ? (r.people.length + 1) + " people" : "Just you so far") : r.pid === "owner" ? "Private message" : (r.cos || []).map(k => (rooms().find(x => x.key === k) || {}).name).filter(Boolean).join(", ");
  const row = r => `<button type="button" class="kc-i ${cur() === r ? "on" : ""} ${r.unread ? "new" : ""}" data-kcroom="${esc(r.room)}" style="--c:${color(r)}"><span class="kc-a ${r.kind === "dm" ? "p" : ""}" aria-hidden="true">${esc(mono(r.name))}</span><span><b>${esc(r.name)}</b><small>${esc(line(r))}</small></span><span class="kc-m">${r.last ? esc(when(r.last.at)) : ""}${r.unread ? `<i aria-label="${r.unread} new">${some(r.unread)}</i>` : ""}</span></button>`;
  const byLast = (a, b) => (b.last ? b.last.id : 0) - (a.last ? a.last.id : 0) || (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1);
  function listHTML() {
    if (!H) return `<div class="kc-0">${err ? `<b>Chat didn't load</b>${esc(err)}<br><button type="button" class="kc-w" data-kcagain>Try again</button>` : "Opening chat…"}</div>`;
    const cos = rooms().filter(r => r.kind === "co").sort(byLast), dm = rooms().filter(r => r.kind === "dm"), talk = dm.filter(r => r.last).sort(byLast);
    if (seg === "people") { const s = q.trim().toLowerCase(), l = dm.filter(r => !s || r.name.toLowerCase().includes(s) || (r.cos || []).some(k => ((rooms().find(x => x.key === k) || {}).name || "").toLowerCase().includes(s))).sort((a, b) => a.pid === "owner" ? -1 : b.pid === "owner" ? 1 : a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1); return l.map(row).join("") || `<div class="kc-0">${s ? "Nobody by that name on your companies." : "Nobody else is on your companies yet."}</div>`; }
    return (talk.length ? `<h3>Private messages</h3>${talk.map(row).join("")}` : "") + `<h3>Companies</h3>${cos.map(row).join("")}`;
  }
  // Text alerts: a teammate's own number and switch, or Dr. Dorsey's switch for everyone.
  function textsHTML() {
    const x = H && H.texts; if (!x) return ""; const list = (t, l) => l && l.length ? `<p><b>${t}</b> ${esc(l.join(", "))}</p>` : "";
    const top = o.owner ? [x.on ? `Texts on for ${x.can} of ${x.all} people` : "Texts are off for everyone", txo ? "Close" : "See who"]
      : !x.on ? ["Texts are off", txo ? "Close" : "Turn on"] : x.bad ? [`Texts aren't reaching the number ending ${esc(x.end)}`, txo ? "Close" : "Fix"] : x.end ? [`Texts on, number ending ${esc(x.end)}`, txo ? "Close" : "Change"] : ["Get a text when a message is waiting", txo ? "Close" : "Add number"];
    const how = "One text at most every 4 hours, 9 AM to 9 PM Eastern. It never shows the message.";
    return `<button type="button" data-kctx aria-expanded="${txo}"><span>${top[0]}</span><em>${top[1]}</em></button>` + (!txo ? "" : `<div class="kc-tp">` + (o.owner
      ? `<p>Teammates get a text from ${esc(x.line || "the team line")} when a message has waited 10 minutes. ${how}</p>${list("Number needed:", x.need)}${o.numbers && x.need && x.need.length ? `<p><a href="${o.numbers}">Confirm numbers</a></p>` : ""}${list("Not going through:", x.bad)}${list("Turned theirs off:", x.off)}<button type="button" class="kc-w ${x.on ? "" : "kc-go2"}" data-kcton="${!x.on}">${x.on ? "Turn texts off for everyone" : "Turn texts on"}</button>`
      : `<p>${how}</p>${!x.on && x.end ? `<button type="button" class="kc-w kc-go2" data-kcton="true">Text the number ending ${esc(x.end)}</button>` : ""}<form data-kctf><input type="tel" inputmode="tel" autocomplete="tel" placeholder="${x.end ? "New mobile number" : "Your mobile number"}" aria-label="Your mobile number" maxlength="24"><button type="submit" class="kc-w kc-go2">Save</button></form>${txe ? `<p class="kc-te" role="alert">${esc(txe)}</p>` : ""}${x.on && x.end ? '<button type="button" class="kc-w" data-kcton="false">Turn texts off</button>' : ""}`) + `</div>`);
  }
  async function setTexts(d, done) {
    txe = ""; try { const a = await o.api("texts", d); if (H) H.texts = a.texts; txo = !!o.owner; if (o.toast) o.toast(done); } catch (e) { txe = e.message; if (o.owner && o.toast) o.toast(txe); }
    const b = host.querySelector(".kc-tx"), i = b && b.querySelector("input"), v = i && i.value; if (b) b._h = ""; paint(); const j = b && b.querySelector("input"); if (j && v && txe) j.value = v;
  }
  function bubbles(r, c) {
    let d = "", prev = null; const out = [];
    const all = r.m.concat(r.wait);
    if (r.more) out.push('<button type="button" class="kc-w" data-kcmore style="align-self:center;margin-bottom:6px">Earlier messages</button>');
    all.forEach((m, i) => {
      const k = dayName(m.at); if (k !== d) { out.push(`<div class="kc-d">${esc(k)}</div>`); d = k; prev = null; }
      const next = all[i + 1], start = !prev || prev.who !== m.who || Date.parse(m.at) - Date.parse(prev.at) > 6e5, end = !next || next.who !== m.who || dayName(next.at) !== k || Date.parse(next.at) - Date.parse(m.at) > 6e5;
      const foot = m.bad ? "Not sent. " + esc(m.bad) : m.key ? "Sending…" : end || r.tap === m.id ? esc(hour(m.at)) : "";
      out.push(`<div class="kc-b ${m.mine ? "me" : ""} ${start ? "s" : ""} ${m.gone ? "x" : ""} ${m.bad ? "bad" : ""}" ${m.id ? `data-id="${m.id}"` : ""}>${start && !m.mine && c.kind === "co" ? `<span style="--c:${m.who === "owner" ? "#f2b93b" : hue(m.who)}">${esc(m.name || "Teammate")}</span>` : ""}<p ${m.mine && m.id && !m.gone ? 'data-kctap tabindex="0"' : ""}>${m.gone ? "Message removed" : text(m.text)}</p>${foot ? `<small>${foot}</small>` : ""}${m.bad ? `<div style="display:flex;gap:6px"><button type="button" data-kcretry="${m.key}">Send again</button><button type="button" data-kcdrop="${m.key}">Delete</button></div>` : r.tap && r.tap === m.id && !m.gone ? '<button type="button" data-kcrm>Remove this message</button>' : ""}</div>`); prev = m;
    });
    return out.join("") || `<div class="kc-0"><b>${r.got ? "No messages yet" : "Loading…"}</b>${r.got ? c.kind === "co" ? "Write the first one. Everyone on " + esc(c.name) + " will see it." : "Say hi to " + esc(c.name) + "." : ""}</div>`;
  }
  function paint(bottom) {
    const c = cur(), is1 = one(); host.classList.toggle("one", !!is1); host.classList.toggle("in", !!asked); document.documentElement.classList.toggle("kc-in", !!(is1 && asked));
    if (none) { host.classList.remove("in"); host.innerHTML = `<div class="kc-l" style="grid-column:1/-1"><div class="kc-0"><b>Chat isn't open here</b>${esc(none)}</div></div>`; return; }
    if (!host.querySelector(".kc-li")) host.innerHTML = `<section class="kc-l" aria-label="Chats"><div class="kc-seg"><button type="button" data-kcseg="chats">Chats</button><button type="button" data-kcseg="people">People</button></div><div class="kc-f"><input type="search" id="kc-q" placeholder="Find a teammate" aria-label="Find a teammate" autocomplete="off"></div><div class="kc-tx" hidden></div><div class="kc-li"></div><div class="kc-note">This is a work chat. Messages are kept with The Kollective's records.</div></section><section class="kc-r" aria-label="Messages"></section>`;
    const li = host.querySelector(".kc-li"), y = li.scrollTop; host.querySelectorAll("[data-kcseg]").forEach(b => { b.classList.toggle("on", b.dataset.kcseg === seg); b.setAttribute("aria-pressed", b.dataset.kcseg === seg); });
    host.querySelector(".kc-f").hidden = seg !== "people"; const L = listHTML(); if (li._h !== L) { li.innerHTML = L; li._h = L; li.scrollTop = y; }
    const tx = host.querySelector(".kc-tx"), X = textsHTML(); if (tx._h !== X) { tx.innerHTML = X; tx._h = X; } tx.hidden = !X; tx.classList.toggle("bad", !!(H && H.texts && !o.owner && H.texts.bad));
    const box = host.querySelector(".kc-r");
    if (!asked) { shown = ""; box.innerHTML = '<div class="kc-0"><b>Pick a chat</b>Choose a company to talk to everyone on it, or People to message one person.</div>'; return; }
    if (!c) { shown = ""; box.innerHTML = `<div class="kc-0">${H ? "<b>This chat isn't open to you</b>Pick another one." : err ? `<b>Chat didn't load</b>${esc(err)}<br><button type="button" class="kc-w" data-kcagain>Try again</button>` : "Opening chat…"}</div>`; return; }
    const r = room(c.room); box.style.setProperty("--c", color(c));
    if (shown !== c.room) {
      shown = c.room; who = false; bottom = true;
      box.innerHTML = `<header class="kc-h"><span class="kc-a ${c.kind === "dm" ? "p" : ""}" aria-hidden="true">${esc(mono(c.name))}</span><div><h2>${esc(c.name)}</h2><small></small></div>${c.kind === "co" ? '<button type="button" class="kc-w" data-kcwho aria-expanded="false">Who\'s here</button>' : ""}</header><div class="kc-who" hidden></div><div class="kc-off" role="status" hidden></div><div class="kc-ms" role="log" aria-live="polite" tabindex="-1"></div><form class="kc-c"><textarea id="kc-t" rows="1" maxlength="2000" enterkeyhint="${is1 ? "enter" : "send"}" placeholder="Message ${esc(c.name)}" aria-label="Message ${esc(c.name)}"></textarea><button type="submit">Send</button></form>`;
      const ta = box.querySelector("textarea"); ta.value = DRAFT[c.room] || ""; grow(ta);
    }
    box.querySelector(".kc-h small").textContent = c.kind === "dm" ? "Private between you and " + c.name : (o.owner ? (c.people || []).length + " people and you" : (c.people || []).length + 1 + " people, plus Dr. Dorsey");
    const w = box.querySelector(".kc-who"); w.hidden = !who; if (who) w.textContent = ["You"].concat(c.people || [], o.owner ? [] : ["Dr. Dorsey"]).join(", ");
    const off = box.querySelector(".kc-off"); off.hidden = !err; off.textContent = err ? "Not connected. New messages will show when you're back online." : "";
    const ms = box.querySelector(".kc-ms"), end = ms.scrollHeight - ms.scrollTop - ms.clientHeight < 90, B = bubbles(r, c); if (ms._h !== B) { ms.innerHTML = B; ms._h = B; }
    if (bottom || end) ms.scrollTop = ms.scrollHeight;
  }
  const grow = ta => { ta.style.height = "auto"; ta.style.height = Math.min(140, Math.max(48, ta.scrollHeight + 2)) + "px"; };

  /* ---------- sending ---------- */
  const newKey = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12));
  async function deliver(id, m) {
    const r = room(id); delete m.bad; paint(true);
    try { const a = await o.api("send", { room: id, text: m.text, key: m.key }); r.wait = r.wait.filter(x => x !== m); put(r, [a.message]); const h = rooms().find(x => x.room === id); if (h) h.last = { id: a.message.id, at: a.message.at, mine: true, name: a.message.name, text: a.message.text }; }
    catch (e) { m.bad = e.told ? e.message : "Check your connection."; }
    last = Date.now(); if (alive()) paint(true); soon();
  }
  function send() {
    const c = cur(), ta = host.querySelector("#kc-t"); if (!c || !ta) return; const v = ta.value.trim(); if (!v) { ta.focus(); return; }
    const m = { key: newKey(), at: new Date().toISOString(), who: H.me, mine: true, text: v }; ta.value = ""; DRAFT[c.room] = ""; grow(ta); ta.focus({ preventScroll: true }); room(c.room).wait.push(m); deliver(c.room, m);
  }
  host.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); if (e.target.matches("[data-kctf]")) { const i = e.target.querySelector("input"); return setTexts({ phone: i.value }, "Saved. You'll get a text when a message is waiting."); } send(); });
  host.addEventListener("input", e => { if (e.target.id === "kc-t") { const c = cur(); if (c) DRAFT[c.room] = e.target.value; grow(e.target); last = Date.now(); } if (e.target.id === "kc-q") { q = e.target.value; paint(); } });
  host.addEventListener("change", e => e.stopPropagation());
  host.addEventListener("keydown", e => {
    if (e.target.id === "kc-t" && e.key === "Enter" && !e.shiftKey && !e.isComposing && !one()) { e.preventDefault(); send(); }
    if (e.target.matches("[data-kctap]") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.target.click(); }
    e.stopPropagation();
  });
  host.addEventListener("click", async e => {
    if (e.target.closest("a")) return; e.stopPropagation(); const b = e.target.closest("button,[data-kctap]"); if (!b) return; const x = b.dataset, c = cur(), r = c && room(c.room);
    if (x.kcseg) { seg = x.kcseg; paint(); if (seg === "people" && !one()) host.querySelector("#kc-q").focus(); return; }
    if (x.kcroom) { o.go(x.kcroom); return; }
    if ("kctx" in x) { txo = !txo; txe = ""; return paint(); }
    if (x.kcton) { b.disabled = true; return setTexts({ on: x.kcton === "true" }, x.kcton === "true" ? "Texts are on" : "Texts are off"); }
    if ("kcagain" in x) { err = ""; paint(); return soon(); }
    if ("kcwho" in x) { who = !who; b.setAttribute("aria-expanded", who); return paint(); }
    if (!r) return;
    if ("kctap" in x) { const id = +b.parentElement.dataset.id; r.tap = r.tap === id ? 0 : id; return paint(); }
    if ("kcrm" in x) { const id = r.tap; r.tap = 0; b.disabled = true; try { await o.api("remove", { id }); put(r, [], [id]); pick = 0; } catch (er) { if (o.toast) o.toast(er.message); } paint(); return soon(); }
    if (x.kcretry) { const m = r.wait.find(m => m.key === x.kcretry); if (m) deliver(c.room, m); return; }
    if (x.kcdrop) { r.wait = r.wait.filter(m => m.key !== x.kcdrop); return paint(); }
    if ("kcmore" in x) { b.disabled = true; b.textContent = "Loading…"; try { const ms = host.querySelector(".kc-ms"), h = ms.scrollHeight, a = await o.api("open", { room: c.room, before: r.m[0].id }); r.more = a.more; put(r, a.messages); paint(); ms.scrollTop = ms.scrollHeight - h; } catch (er) { if (o.toast) o.toast(er.message); ms_(); paint(); } }
  });
  const ms_ = () => { const m = host.querySelector(".kc-ms"); if (m) m._h = ""; };
  // On a phone the open chat fills the screen above the keyboard.
  const vv = window.visualViewport, fit = () => { if (!host.classList.contains("one")) return; host.style.setProperty("--kcb", Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + "px"); host.style.setProperty("--kct", Math.round(vv.offsetTop) + "px"); const m = host.querySelector(".kc-ms"); if (m && document.activeElement && document.activeElement.id === "kc-t") m.scrollTop = m.scrollHeight; };
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }

  let started = false;
  return {
    // Starts checking for new messages (the count shows on the Chat buttons even when chat is closed).
    start() { if (!started) { started = true; soon(); } },
    // Puts the chat inside `el`, on the given room ("" for the list, "key:sos" for a company).
    put(el, r) { const y = [".kc-ms", ".kc-li"].map(s => { const x = host.querySelector(s); return x ? x.scrollTop : 0; }), same = asked === (r || ""), was = asked; asked = r || ""; el.appendChild(host); paint(!same); if (same) [".kc-ms", ".kc-li"].forEach((s, i) => { const x = host.querySelector(s); if (x) x.scrollTop = y[i]; }); badge(); if (!same || !was) { last = Date.now(); if (started) soon(); } },
    out() { document.documentElement.classList.remove("kc-in"); badge(); },
    name: r => { const c = r && find(r); return c ? c.name : ""; }, color: r => { const c = r && find(r); return c ? color(c) : "#22d3ee"; },
    count, ready: () => !!H
  };
};
/* Talks to the chat service with this page's own link. */
window.KChat.api = pass => async (action, data) => {
  let r, j; try { r = await fetch("https://wfkohcwxxsrhcxhepfql.supabase.co/functions/v1/team-chat", { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ action, data }, pass)), signal: AbortSignal.timeout(20000) }); j = await r.json(); } catch (_) { throw new Error("Check your connection and try again."); }
  if (!r.ok || !j || j.ok === false) throw Object.assign(new Error((j && j.error) || "That didn't go through. Try again."), { told: true, code: j && j.code }); return j;
};
})();
