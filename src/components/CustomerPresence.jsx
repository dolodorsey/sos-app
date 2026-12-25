'use client';
import {useEffect} from 'react';
const SB='https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK='sb_publishable_x_QDbPwZuhbqB1bd58MLvg_ADSiFODN';
const stored=()=>{try{const s=JSON.parse(localStorage.getItem('sos_session'));if(!s?.access_token||!s?.user)return null;if(s.expires_at&&s.expires_at<Date.now()/1000)return null;return s}catch{return null}};

// Foreground only. The RPC takes no customer ID, position or client timestamp.
export default function CustomerPresence() {
  useEffect(() => {
    let pending = false;
    const controller = new AbortController();
    const beat = async () => {
      if (pending || document.visibilityState !== 'visible' || !navigator.onLine) return;
      const token = stored()?.access_token;
      if (!token) return;
      pending = true;
      try {
        await fetch(SB+'/rest/v1/rpc/sos_customer_checkin_v1', {
          method:'POST', cache:'no-store', signal:controller.signal,
          headers:{apikey:SK,Authorization:'Bearer '+token,'Content-Type':'application/json'},
          body:'{}'
        });
      } catch { /* Offline or leaving the screen. Retry at next foreground tick. */ }
      finally { pending = false; }
    };
    beat();
    const timer = setInterval(beat,60000);
    document.addEventListener('visibilitychange',beat);
    window.addEventListener('online',beat);
    window.addEventListener('pageshow',beat);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener('visibilitychange',beat);
      window.removeEventListener('online',beat);
      window.removeEventListener('pageshow',beat);
    };
  },[]);
  return null;
}
