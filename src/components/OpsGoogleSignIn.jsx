'use client';

// Google / Apple / Facebook sign-in for the S.O.S. admin pages (/ops, /ops/marketplace,
// /ops/heroes, /ops/network). Each button shows only once that option is switched on in
// S.O.S. sign-in settings. The provider brings the person back to the same admin page;
// takeGoogleReturn() turns that return into the shared admin session (sos_ops_session).
// Admin access is still decided by the server: only an active S.O.S. admin or the owner gets in.

import SocialSignIn from './SocialSignIn';
import {takeSocialReturn} from '../lib/sosSocialAuth';

export function takeGoogleReturn(){return Boolean(takeSocialReturn('sos_ops_session'))}

export default function OpsGoogleSignIn({disabled=false}){
 return <SocialSignIn disabled={disabled} dividerText="or sign in with email"/>;
}
