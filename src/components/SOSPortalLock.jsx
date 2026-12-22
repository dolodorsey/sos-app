'use client';

// Shown when someone signed in on one side of S.O.S. opens the other side.
// The only way across is to sign out here and sign in through this side's login.
export default function SOSPortalLock({ signedInAs, here, onSignOut, homeHref, notHero = false }) {
  const otherName = signedInAs === 'hero' ? 'Hero Command' : 'the CIVILLIAN app';
  const hereName = here === 'hero' ? 'Hero Command' : 'the CIVILLIAN app';
  return (
    <main className="sos-portal-lock" role="main" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 20, background: 'radial-gradient(circle at 70% 15%,rgba(255,59,66,.16),transparent 30%),linear-gradient(155deg,#07101b,#05090f 72%)', color: '#fff', fontFamily: 'DM Sans,system-ui,sans-serif' }}>
      <section style={{ width: 'min(520px,100%)', padding: 'clamp(24px,6vw,40px)', borderRadius: 26, border: '1px solid rgba(255,90,96,.22)', background: 'rgba(8,18,30,.94)', boxShadow: '0 30px 90px rgba(0,0,0,.45)', textAlign: 'center' }}>
        <div style={{ display: 'inline-grid', placeItems: 'center', width: 58, height: 58, borderRadius: 16, background: '#ff3b42', fontWeight: 900, letterSpacing: '.04em', marginBottom: 18 }}>SOS</div>
        <h1 style={{ margin: '0 0 12px', fontSize: 'clamp(22px,6vw,28px)', lineHeight: 1.15 }}>
          {notHero ? 'This account is not a Superhero yet' : `You're signed in to ${otherName}`}
        </h1>
        <p style={{ margin: '0 0 24px', color: '#b9c3d0', fontSize: 16, lineHeight: 1.5 }}>
          {notHero
            ? 'Hero Command is only for approved Superheros. Sign out, then sign in with your Superhero login.'
            : `To use ${hereName}, sign out first, then sign in here. Each side has its own sign-in.`}
        </p>
        <button type="button" onClick={onSignOut} style={{ width: '100%', padding: '16px', border: 'none', borderRadius: 14, background: 'linear-gradient(135deg,#ff3b42,#c81e2a)', color: '#fff', fontSize: 17, fontWeight: 800, cursor: 'pointer' }}>
          Sign out and sign in here
        </button>
        {!notHero && homeHref && (
          <a href={homeHref} style={{ display: 'block', marginTop: 14, color: '#ff8a8f', fontSize: 15, fontWeight: 700 }}>
            Stay signed in and go back to {otherName}
          </a>
        )}
        {notHero && (
          <a href="/hero/apply" style={{ display: 'block', marginTop: 14, color: '#ff8a8f', fontSize: 15, fontWeight: 700 }}>
            Apply to become a Superhero
          </a>
        )}
      </section>
    </main>
  );
}
