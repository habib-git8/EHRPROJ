import { useState } from "react";
import TopBar from "../components/TopBar";

import { getUser } from "../auth";
import { onboardHospital } from "../api";

export default function DashboardRootAdmin() {
  const [form, setForm] = useState({
    hospitalId: "",
  });
  const [msg, setMsg] = useState("");
  const [hospitalCredentials, setHospitalCredentials] = useState(null);
  const [showCredentials, setShowCredentials] = useState(false);

  async function onboardHospitalSubmit() {
    setMsg("");
    setHospitalCredentials(null);
    setShowCredentials(false);
    try {
      // Payload for backend API
      const payload = {
        adminId: getUser(), // root admin ID
        hospitalId: form.hospitalId,
        
      };

      const res = await onboardHospital(payload);
      setMsg("✅ " + (res?.message || "Hospital onboarded successfully"));
      
      // Store credentials for display
      if (res?.credentials) {
        setHospitalCredentials(res.credentials);
        setShowCredentials(true);
      }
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

        {/* 🔐 Display Hospital Credentials */}
        {hospitalCredentials && (
          <div className="bg-purple-50 border border-purple-300 rounded p-4 mb-6">
            <button
              onClick={() => setShowCredentials(!showCredentials)}
              className="font-semibold text-purple-700 mb-3 flex items-center gap-2"
            >
              {showCredentials ? "▼" : "▶"} 🔐 Hospital Credentials (Save Securely)
            </button>
            {showCredentials && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Private Key:</label>
                  <textarea
                    readOnly
                    value={hospitalCredentials.privateKey}
                    className="w-full h-32 border p-2 rounded text-xs bg-white font-mono"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(hospitalCredentials.privateKey)}
                    className="mt-2 px-3 py-1 bg-purple-600 text-white text-sm rounded hover:bg-purple-700"
                  >
                    📋 Copy Private Key
                  </button>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Certificate:</label>
                  <textarea
                    readOnly
                    value={hospitalCredentials.certificate}
                    className="w-full h-24 border p-2 rounded text-xs bg-white font-mono"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(hospitalCredentials.certificate)}
                    className="mt-2 px-3 py-1 bg-purple-600 text-white text-sm rounded hover:bg-purple-700"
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
