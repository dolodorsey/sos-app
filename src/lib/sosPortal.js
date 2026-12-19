// Which side of S.O.S. this phone's session was signed in through.
// A Superhero can also use S.O.S. as a CIVILLIAN (customer), but each side is a
// separate sign-in: switching sides means signing out and signing in through the
// other side's login. The side is saved on the session itself, so signing out
// clears it.
export const CIVILIAN = 'civilian';
export const HERO = 'hero';

const read = () => { try { return JSON.parse(localStorage.getItem('sos_session')) || null; } catch { return null; } };

// Save a session that was signed in through one side.
export const savePortalSession = (session, portal) => {
  const next = { ...session, portal };
  localStorage.setItem('sos_session', JSON.stringify(next));
  return next;
};

// The side the current session was signed in through. Older sessions saved before
// sides existed carry no side: they count as the side that matches the account type.
export const portalFor = (session, role) => session?.portal || (role === 'hero' ? HERO : CIVILIAN);

export const currentPortal = () => read()?.portal || null;

// The account type the screen should act on. On the CIVILLIAN side even a Superhero
// account acts as a customer; otherwise the account type stands.
export const actingRole = (role) => (currentPortal() === CIVILIAN ? 'citizen' : role);
