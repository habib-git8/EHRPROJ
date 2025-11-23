import { useState } from "react";
import { post } from "../api";
import InputField from "../components/InputField";
import Section from "../components/Section";

export default function RegisterPatient() {
  const [adminId, setAdminId] = useState("hospitalAdmin");
  const [doctorId, setDoctorId] = useState("Doctor-Habib01");
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState("");
  const [result, setResult] = useState(null);

  async function handleRegister() {
    const [data, err] = await post("/registerPatient", {
      adminId, doctorId, userId, name, dob, city
    });
    setResult(err ? { error: err } : data);
  }

  return (
    <div style={{ maxWidth: 600, margin: "40px auto" }}>
      <h2>Register New Patient</h2>
      <Section>
        <InputField label="Admin ID" value={adminId} onChange={setAdminId}/>
        <InputField label="Doctor ID" value={doctorId} onChange={setDoctorId}/>
        <InputField label="Patient ID (userId)" value={userId} onChange={setUserId}/>
        <InputField label="Name" value={name} onChange={setName}/>
        <InputField label="DOB (dd-mm-yyyy)" value={dob} onChange={setDob}/>
        <InputField label="City" value={city} onChange={setCity}/>
        <button onClick={handleRegister} style={btn}>Register</button>
        <pre>{result && JSON.stringify(result, null, 2)}</pre>
      </Section>
    </div>
  );
}

const btn = {
  background: "#2563eb",
  color: "white",
  padding: "10px 16px",
  border: "none",
  borderRadius: 8,
  cursor: "pointer"
};
