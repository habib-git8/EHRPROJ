import { useState } from "react";
import TopBar from "../components/TopBar";
import { onboardDoctor } from "../api";
import { getUser } from "../auth";

export default function DashboardHospital() {
  const [form, setForm] = useState({
    doctorId: "",
    name: "",
    hospitalName: "Hospital01-ABC",
    city: "Dublin",
  });
  const [msg, setMsg] = useState("");

  async function submit() {
    setMsg("");
    try {
      const payload = {
        adminId: 'hospitalAdmin', // or derive from UI if required by your API
        userId: form.doctorId,       // hospital admin id from wallet (backend validates role)
        // doctorId: form.doctorId,
        name: form.name,
        hospitalName: form.hospitalName,
        city: form.city,
        hospitalId: getUser(),  // logged in hospital admin ID
      };
      const res = await onboardDoctor(payload);
      setMsg("✅ " + (res?.message || "Doctor onboarded"));
    } catch (e) {
      setMsg("❌ " + (e.response?.data?.message || e.message));
    }
  }

  return (
    <>
      <TopBar />
      <div className="max-w-3xl mx-auto p-6">
        <h2 className="text-2xl font-semibold mb-4">Hospital Admin Dashboard</h2>

        <div className="bg-white shadow rounded p-4 mb-6">
          <h3 className="font-medium mb-3">Onboard Doctor</h3>
          <div className="grid grid-cols-2 gap-3">
            <input className="border p-2 rounded" placeholder="Doctor ID (e.g., Doctor-XYZ01)" value={form.doctorId} onChange={(e)=>setForm({...form,doctorId:e.target.value})}/>
            <input className="border p-2 rounded" placeholder="Doctor Name" value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/>
            <input className="border p-2 rounded" placeholder="Hospital Name" value={form.hospitalName} onChange={(e)=>setForm({...form,hospitalName:e.target.value})}/>
            <input className="border p-2 rounded" placeholder="City" value={form.city} onChange={(e)=>setForm({...form,city:e.target.value})}/>
          </div>
          <button onClick={submit} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">Onboard Doctor</button>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
        </div>
      </div>
    </>
  );
}
