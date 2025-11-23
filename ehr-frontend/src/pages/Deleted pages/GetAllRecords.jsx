import { useState } from "react";
import { post } from "../api";
import InputField from "../components/InputField";
import Section from "../components/Section";

export default function GetAllRecords() {
  const [userId, setUserId] = useState("");
  const [patientId, setPatientId] = useState("");
  const [result, setResult] = useState(null);

  async function handleFetch() {
    const [data, err] = await post("/getAllRecordsByPatientId", { userId, patientId });
    setResult(err ? { error: err } : data);
  }

  return (
    <div style={{ maxWidth: 600, margin: "40px auto" }}>
      <h2>View All Records</h2>
      <Section>
        <InputField label="User ID" value={userId} onChange={setUserId}/>
        <InputField label="Patient ID" value={patientId} onChange={setPatientId}/>
        <button onClick={handleFetch} style={btn}>Fetch</button>
        <pre>{result && JSON.stringify(result, null, 2)}</pre>
      </Section>
    </div>
  );
}
const btn = {
  background: "#0f172a",
  color: "white",
  padding: "10px 16px",
  border: "none",
  borderRadius: 8,
  cursor: "pointer"
};
