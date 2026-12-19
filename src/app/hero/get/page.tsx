import SOSDownloadSmart from "../../../components/SOSDownloadSmart";

export const metadata = {
  title: "Get S.O.S. Hero",
  description: "Add S.O.S. to your Home Screen. Roadside help in Atlanta.",
};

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
        <img src="/brand/sos-logo.webp" alt="S.O.S. Superheros On Standby" width={220} height={200} style={{ display: "block", width: "132px", height: "auto", margin: "0 auto 16px" }} />
        <h1 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "0 0 8px", letterSpacing: "-0.02em" }}>
          Get S.O.S. Hero
        </h1>
        <p style={{ color: "#E53E3E", fontSize: "1rem", margin: 0 }}>
          Keep your provider portal handy.
        </p>
      </div>

      <SOSDownloadSmart provider />

      <p style={{ marginTop: "48px", color: "rgba(245,240,232,0.25)", fontSize: "0.75rem" }}>
        S.O.S. is roadside assistance, not an emergency service. In an emergency, call 911.
      </p>
    </div>
  );
}
