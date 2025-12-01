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
  const [doctorCredentials, setDoctorCredentials] = useState(null);
  const [showCredentials, setShowCredentials] = useState(false);

  async function submit() {
    setMsg("");
    setDoctorCredentials(null);
    setShowCredentials(false);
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
      
      // Store credentials for display
      if (res?.credentials) {
        setDoctorCredentials(res.credentials);
        setShowCredentials(true);
      }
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

        {/* 🔐 Display Doctor Credentials */}
        {doctorCredentials && (
          <div className="bg-blue-50 border border-blue-300 rounded p-4 mb-6">
            <button
              onClick={() => setShowCredentials(!showCredentials)}
              className="font-semibold text-blue-700 mb-3 flex items-center gap-2"
            >
              {showCredentials ? "▼" : "▶"} 🔐 Doctor Credentials (Save Securely)
            </button>
            {showCredentials && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Private Key:</label>
                  <textarea
                    readOnly
                    value={doctorCredentials.privateKey}
                    className="w-full h-32 border p-2 rounded text-xs bg-white font-mono"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(doctorCredentials.privateKey)}
                    className="mt-2 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                  >
                    📋 Copy Private Key
                  </button>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Certificate:</label>
                  <textarea
                    readOnly
                    value={doctorCredentials.certificate}
                    className="w-full h-24 border p-2 rounded text-xs bg-white font-mono"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(doctorCredentials.certificate)}
                    className="mt-2 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                  >
                    📋 Copy Certificate
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
