import { useState } from "react";
import { post } from "../api";
import InputField from "../components/InputField";
import Section from "../components/Section";

export default function AddRecord() {
  const [patientId, setPatientId] = useState("");
  const [userId, setUserId] = useState("Doctor-Habib01");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");
  const [result, setResult] = useState(null);

  async function handleAdd() {
    const [data, err] = await post("/addRecord", {
      patientId, userId, diagnosis, prescription
    });
    setResult(err ? { error: err } : data);
  }

  return (
    <div style={{ maxWidth: 600, margin: "40px auto" }}>
      <h2>Add Record (Doctor)</h2>
      <Section>
        <InputField label="Patient ID" value={patientId} onChange={setPatientId}/>
        <InputField label="Diagnosis" value={diagnosis} onChange={setDiagnosis}/>
        <InputField label="Prescription" value={prescription} onChange={setPrescription}/>
        <button onClick={handleAdd} style={btn}>Add Record</button>
        <pre>{result && JSON.stringify(result, null, 2)}</pre>
      </Section>
    </div>
  );
}
const btn = {
  background: "#1d4ed8",
  color: "white",
  padding: "10px 16px",
  border: "none",
  borderRadius: 8,
  cursor: "pointer"
};
