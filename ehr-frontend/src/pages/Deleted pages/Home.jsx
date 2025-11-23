import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div style={{ maxWidth: 800, margin: "40px auto", padding: 16 }}>
      <h1 style={{ marginBottom: 8 }}>EHR Frontend</h1>
      <p style={{ color: "#555", marginBottom: 24 }}>
        Choose a role to continue.
      </p>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
        <Link to="/patient" style={btn}>Patient Dashboard</Link>
        <Link to="/doctor" style={btn}>Doctor Dashboard</Link>
      </div>
    </div>
  );
}

const btn = {
  display: "block",
  textAlign: "center",
  padding: "14px 16px",
  background: "#111827",
  color: "#fff",
  borderRadius: 10,
  textDecoration: "none",
  fontWeight: 600
};
