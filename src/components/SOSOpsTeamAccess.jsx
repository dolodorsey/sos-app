'use client';

import React, { useEffect, useState } from 'react';

// Operations Command → Team access.
// Owner and admins can see who has admin access. Only the owner (the highest admin)
// can add, change or remove admins. Access can be given to an email before that
// person has an S.O.S. login; it starts once they confirm their email.
const SB = 'https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK = 'sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';
const rpc = async (token, name, body = {}) => {
  const r = await fetch(`${SB}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SK, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.message || d?.error || 'Request failed');
  return d;
};

const LEVEL = { owner: 'Owner — highest admin', admin: 'Admin' };
const STATUS = { active: 'Active', waiting_for_login: 'Waiting for them to create and confirm their login', removed: 'Removed' };

export default function SOSOpsTeamAccess({ token, myEmail }) {
  const [access, setAccess] = useState(null);
  const [open, setOpen] = useState(false);
  const [team, setTeam] = useState([]);
  const [email, setEmail] = useState('');
  const [level, setLevel] = useState('admin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { if (!token) return; rpc(token, 'sos_ops_my_access').then(setAccess).catch(() => setAccess(null)); }, [token]);
  const load = async () => { setError(''); try { setTeam(await rpc(token, 'sos_ops_team') || []); } catch (e) { setError(e.message); } };
  useEffect(() => { if (open) load(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!access?.access_level) return null;
  const isOwner = Boolean(access.is_owner);
  const me = String(myEmail || '').toLowerCase();

  const change = async (targetEmail, targetLevel, active) => {
    if (busy) return;
    if (!active && !window.confirm(`Remove admin access for ${targetEmail}?`)) return;
    if (active && targetLevel === 'owner' && !window.confirm(`Make ${targetEmail} the owner? You will become an admin.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      setTeam(await rpc(token, 'sos_ops_set_team_access', { p_email: targetEmail, p_access_level: targetLevel, p_active: active }) || []);
      setNotice(active ? `${targetEmail} now has ${targetLevel === 'owner' ? 'owner' : 'admin'} access.` : `${targetEmail} no longer has admin access.`);
      if (targetLevel === 'owner' && active) setAccess(await rpc(token, 'sos_ops_my_access'));
      setEmail('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const btn = { padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(255,255,255,.06)', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer' };
  return <>
    <button type="button" onClick={() => setOpen(true)}>Team access</button>
    {open && <div role="dialog" aria-modal="true" aria-label="Team access" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }} style={{ position: 'fixed', inset: 0, zIndex: 6000, background: 'rgba(0,0,0,.6)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <section style={{ width: 'min(760px,100%)', maxHeight: '90dvh', overflow: 'auto', background: '#0b1522', color: '#fff', borderRadius: 20, border: '1px solid rgba(255,90,96,.25)', padding: 'clamp(18px,4vw,28px)', fontFamily: 'DM Sans,system-ui,sans-serif' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div><h2 style={{ margin: 0, fontSize: 24, color: '#ff6a70' }}>Team access</h2><p style={{ margin: '4px 0 0', color: '#b9c3d0', fontSize: 15 }}>You are signed in as {isOwner ? 'the owner (highest admin)' : 'an admin'}.</p></div>
          <button type="button" style={btn} onClick={() => setOpen(false)}>Close</button>
        </div>
        {isOwner && <form onSubmit={(e) => { e.preventDefault(); change(email.trim(), level, true); }} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', gap: 10, margin: '20px 0 8px' }}>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email to give admin access" style={{ padding: '12px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,.2)', background: '#06101b', color: '#fff', fontSize: 16 }} />
          <select value={level} onChange={(e) => setLevel(e.target.value)} style={{ padding: '12px', borderRadius: 10, background: '#06101b', color: '#fff', border: '1px solid rgba(255,255,255,.2)', fontSize: 16 }}><option value="admin">Admin</option><option value="owner">Owner</option></select>
          <button disabled={busy} style={{ ...btn, background: '#ff3b42', border: 'none' }}>{busy ? 'Saving…' : 'Give access'}</button>
        </form>}
        {!isOwner && <p style={{ color: '#b9c3d0', fontSize: 15, margin: '18px 0 8px' }}>Only the owner can add or remove admins.</p>}
        {error && <p role="alert" style={{ color: '#ff8a8f', fontSize: 15, fontWeight: 700 }}>{error}</p>}
        {notice && <p style={{ color: '#7ee2a8', fontSize: 15, fontWeight: 700 }}>{notice}</p>}
        <h3 style={{ fontSize: 17, color: '#ffb36b', margin: '18px 0 10px' }}>Who has access</h3>
        <div style={{ display: 'grid', gap: 10 }}>
          {team.map((row) => <div key={row.email} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,.04)', border: `1px solid ${row.access_level === 'owner' ? 'rgba(255,179,107,.45)' : 'rgba(255,255,255,.1)'}` }}>
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: 16, wordBreak: 'break-all' }}>{row.email}</strong>
              <div style={{ fontSize: 14, color: row.access_level === 'owner' ? '#ffb36b' : '#b9c3d0' }}>{LEVEL[row.access_level] || row.access_level} · {STATUS[row.status] || row.status}</div>
            </div>
            {isOwner && row.email !== me && <div style={{ display: 'flex', gap: 8 }}>
              {row.access_level !== 'owner' && <button type="button" style={btn} disabled={busy} onClick={() => change(row.email, 'owner', true)}>Make owner</button>}
              <button type="button" style={{ ...btn, color: '#ff8a8f' }} disabled={busy} onClick={() => change(row.email, row.access_level === 'owner' ? 'admin' : row.access_level, false)}>Remove</button>
            </div>}
          </div>)}
          {!team.length && !error && <p style={{ color: '#b9c3d0' }}>Loading…</p>}
        </div>
      </section>
    </div>}
  </>;
}
