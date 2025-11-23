import { useState } from "react";
import { post } from "../api";
import InputField from "../components/InputField";
import Section from "../components/Section";

export default function GrantAccess() {
  const [adminId, setAdminId] = useState("hospitalAdmin");
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [userId, setUserId] = useState("");
  const [result, setResult] = useState(null);

  async function handleGrant() {
    const [data, err] = await post("/grantAccess", {
      adminId, doctorIdToGrant: doctorId, patientId, userId
    });
    setResult(err ? { error: err } : data);
  }

  return (
    <div style={{ maxWidth: 600, margin: "40px auto" }}>
      <h2>Grant Access to Doctor</h2>
      <Section>
        <InputField label="Admin ID" value={adminId} onChange={setAdminId}/>
        <InputField label="Patient ID" value={patientId} onChange={setPatientId}/>
        <InputField label="Doctor ID" value={doctorId} onChange={setDoctorId}/>
        <InputField label="User ID" value={userId} onChange={setUserId}/>
        <button onClick={handleGrant} style={btn}>Grant</button>
        <pre>{result && JSON.stringify(result, null, 2)}</pre>
      </Section>
    </div>
  );
}
const btn = {
  background: "#16a34a",
  color: "white",
  padding: "10px 16px",
  border: "none",
  borderRadius: 8,
  cursor: "pointer"
};
