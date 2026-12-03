import SOSDownloadSmart from "../../components/SOSDownloadSmart";

export const metadata = {
  title: "Get the S.O.S. app",
  description: "Get S.O.S. on your phone in one tap. Roadside help in Atlanta.",
};

// One link for everyone. SOSDownloadSmart reads the phone and browser and shows
// the one button that does the next step; it switches iPhones to the App Store
// by itself once Apple approves S.O.S.

export default function DownloadPage() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#080808",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'DM Sans', sans-serif",
      color: "#F5F0E8",
      padding: "40px 20px",
      textAlign: "center",
    }}>

      <div style={{ marginBottom: "32px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sos-logo.webp" alt="S.O.S. Superheros On Standby" width={220} height={200} style={{ display: "block", width: "220px", height: "auto", margin: "0 auto 16px" }} />
        <h1 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "0 0 8px", letterSpacing: "-0.02em" }}>
          Get the S.O.S. app
        </h1>
        <p style={{ color: "#E53E3E", fontSize: "1rem", margin: 0 }}>
          Roadside help in Atlanta. One tap away.
        </p>
      </div>

      <SOSDownloadSmart />

      <p style={{ marginTop: "48px", color: "rgba(245,240,232,0.25)", fontSize: "0.75rem" }}>
        S.O.S. is roadside assistance, not an emergency service. In an emergency, call 911.
      </p>
    </div>
  );
}
