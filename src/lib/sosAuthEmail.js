// Shared sign-up helpers for every S.O.S. sign-up form.
//
// Why this exists (Dec 9, 2026): when someone signs up with an email that already has an
// S.O.S. account, Supabase answers 200 with a placeholder user and sends NO email (it hides
// which emails exist). Our forms took that 200 as "account created, check your email", so
// people waited for an email that never came. Supabase marks that case with an empty
// `identities` list, so every sign-up form now checks it and emails a set-password link instead.

const SB = 'https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK = 'sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';

export const EXISTING_ACCOUNT_MESSAGE =
  'You already have an S.O.S. account with this email. We just emailed you a link to set a new password. Open it, choose your password, then sign in. Check spam if you do not see it in a few minutes.';

// True when the sign-up answer is Supabase's placeholder for an email that is already registered.
export const isExistingAccount = (signupResponse) => {
  const user = signupResponse?.user || signupResponse;
  return Array.isArray(user?.identities) && user.identities.length === 0;
};

// Emails a set-password link. The link opens the site-wide "Choose a new password" window
// (SOSAuthRedirectSessionHost + SOSPasswordRecoveryHost, mounted on every page), the same
// path the "Forgot password?" button already uses. Heroes land back on their application.
export const sendSetPasswordLink = async (email, portal = 'app') => {
  const redirect = portal === 'hero' ? 'https://superherosonstandby.com/hero/apply' : 'https://superherosonstandby.com/app';
  const r = await fetch(`${SB}/auth/v1/recover?redirect_to=${encodeURIComponent(redirect)}`, {
    method: 'POST',
    headers: { apikey: SK, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: String(email || '').trim().toLowerCase() }),
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(d?.msg || d?.error_description || d?.error || 'The set-password email could not be sent. Try "Forgot password?" on the sign-in screen.');
  }
};
