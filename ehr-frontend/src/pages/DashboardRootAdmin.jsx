import { useState } from "react";
import TopBar from "../components/TopBar";

import { getUser } from "../auth";
import { onboardHospital } from "../api";

export default function DashboardRootAdmin() {
  const [form, setForm] = useState({
    hospitalId: "",
  });
  const [msg, setMsg] = useState("");

  async function onboardHospitalSubmit() {
    setMsg("");
    try {
      // Payload for backend API
      const payload = {
        adminId: getUser(), // root admin ID
        hospitalId: form.hospitalId,
        
      };

      const res = await onboardHospital(payload);
      setMsg("✅ " + (res?.message || "Hospital onboarded successfully"));
    } catch (e) {
      console.error(e);
      setMsg("❌ " + (e.response?.data?.message || e.message));
    }
  }

  return (
    <>
      <TopBar />
      <div className="max-w-3xl mx-auto p-6">
        <h2 className="text-2xl font-semibold mb-4">Network Owner Dashboard</h2>

        <div className="bg-white shadow rounded p-4 mb-6">
          <h3 className="font-medium mb-3">Onboard Hospital</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="border p-2 rounded"
              placeholder="Hospital ID (e.g., Hospital-001)"
              value={form.hospitalId}
              onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
            />
           
          </div>

          <button
            onClick={onboardHospitalSubmit}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded"
          >
            Onboard Hospital
          </button>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
        </div>
      </div>
    </>
  );
}
