import './globals.css';
import '../components/sos-mobility.css';
import '../components/sos-customer-v2.css';
import '../components/sos-elite.css';
import '../components/sos-desktop-final.css';
import '../components/sos-membership.css';
import '../components/sos-profile-tools.css';
import '../components/sos-operations-command.css';
import '../components/sos-root-layout-rescue.css';
import '../components/sos-current-media.css';
import '../components/sos-ui-v3.css';
import '../components/sos-ui-v3-desktop-fix.css';
import '../components/sos-authority.css';
import SOSAuthConfirmationGuard from '../components/SOSAuthConfirmationGuard';
import SOSAuthRedirectSessionHost from '../components/SOSAuthRedirectSessionHost';
import SOSPasswordRecoveryHost from '../components/SOSPasswordRecoveryHost';
import SOSSessionRefreshHost from '../components/SOSSessionRefreshHost';
import SOSMarketplaceTruthHost from '../components/SOSMarketplaceTruthHost';
import SOSAccountDeletionHost from '../components/SOSAccountDeletionHost';
import SOSUIUpgradeHost from '../components/SOSUIUpgradeHost';
import SOSRouteShell from '../components/SOSRouteShell';
import KHGTrackingHost from '../components/KHGTrackingHost';
import SOSInstallAppPromptClient from '../components/SOSInstallAppPromptClient';
import '../components/sos-responsive-contract.css';
import '../components/sos-app-native-contract.css';
import '../components/sos-launch.css';
import '../components/sos-app-frame.css';

export const metadata = {
  title: 'S.O.S. — Superheros On Standby | Roadside Mobility Network',
  description: 'Superheros On Standby connects customers with real roadside help and tracks Hero matching and mission progress. SUPERHEROS is the brand’s intentional spelling.',
  keywords: 'SUPERHEROS, Superheros On Standby, S.O.S., SOS, roadside assistance, towing, flat tire help, dead battery, vehicle lockout, mobile mechanic, roadside support',
  authors: [{ name: 'S.O.S. — Superheros On Standby' }],
  metadataBase: new URL('https://superherosonstandby.com'),
  verification: { google: 'NY6jU5Xlu3i_zzWac3ziH99YJpE21DyZK6Efq-m8row', other: { 'msvalidate.01': '4BDB4BA91415BBF26FA39E2648C8BBD6' } },
  alternates: { canonical: '/' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'S.O.S. — Superheros On Standby',
    description: 'SUPERHEROS is the intentionally spelled S.O.S. brand term for real people who show up when help is needed.',
    type: 'website',
    url: 'https://superherosonstandby.com',
    siteName: 'S.O.S. — Superheros On Standby',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'S.O.S. — Superheros On Standby' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og-image.jpg'],
    title: 'S.O.S. — Superheros On Standby',
    description: 'SUPERHEROS: real people who show up when help is needed.',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  userScalable: false,
  themeColor: '#020609',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: `if (/^\\/(get|download|hero\\/get)\\/?$/.test(location.pathname)) {
          window.addEventListener('beforeinstallprompt', function(e) {
            e.preventDefault();
            window.sosInstallPrompt = e;
          });
        }` }} />
        <link id="sos-manifest" rel="manifest" href="/manifest.json" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var p=location.pathname.toLowerCase();if(/^\\/(hero|provider|become-a-provider|launch-updates)(\\/|$)/.test(p)){document.getElementById('sos-manifest').setAttribute('href','/manifest-hero.json');}}catch(e){}})();",
          }}
        />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Cormorant+Garamond:wght@300;400;500;600&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <script src="/sos-safety-guard.js" defer />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var c=window.Capacitor;if(c&&typeof c.isNativePlatform==='function'&&c.isNativePlatform()){var p=location.pathname;if(p==='/'||p==='/index.html'){location.replace('/app/');}}}catch(e){}})();",
          }}
        />
      </head>
      <body>
        <KHGTrackingHost/>
        <SOSSessionRefreshHost/>
        <SOSMarketplaceTruthHost/>
        <SOSAccountDeletionHost/>
        <SOSRouteShell>{children}</SOSRouteShell>
        <SOSUIUpgradeHost/>
        <SOSAuthRedirectSessionHost/>
        <SOSAuthConfirmationGuard/>
        <SOSPasswordRecoveryHost/>
        <SOSInstallAppPromptClient/>
      </body>
    </html>
  );
}
