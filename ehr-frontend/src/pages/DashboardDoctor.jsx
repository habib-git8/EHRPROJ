import { useState } from "react";
import TopBar from "../components/TopBar";
import { addRecord, getAllRecordsByPatientId, registerPatient, presignUpload } from "../api";
import { getUser } from "../auth";

export default function DashboardDoctor() {
  const user = getUser();
  const [recordForm, setRecordForm] = useState({ patientId: "", diagnosis: "", prescription: "", userId: user });
  const [lookupPatientId, setLookupPatientId] = useState("");
  const [records, setRecords] = useState([]);
  const [msg, setMsg] = useState("");
  const [recordFile, setRecordFile] = useState(null);
  const [reg, setReg] = useState({ name: "", dob: "", city: "", doctorId: "" });
  const [patientCredentials, setPatientCredentials] = useState(null);
  const [showCredentials, setShowCredentials] = useState(false);
  // logged in doctorId
  async function submitRegistration() {
    setMsg("");
    setPatientCredentials(null);
    setShowCredentials(false);
    try {
      const payload = {
        adminId: "hospitalAdmin",        // or drive from UI if required by your API
        doctorId: user,
        userId: reg.name,
        name: reg.name,
        dob: reg.dob,
        city: reg.city
      };
      const res = await registerPatient(payload);
      setMsg("✅ " + (res?.message || "Patient onboarded"));
      
      // Store credentials for display
      if (res?.credentials) {
        setPatientCredentials(res.credentials);
        setShowCredentials(true);
      }
    } catch (e) {
      setMsg("❌ " + (e.response?.data?.message || e.message));
    }
  }

  async function submitRecord() {
    setMsg("");
    try {
      if (!recordForm.patientId) {
        setMsg("❌ Patient ID is required");
        return;
      }

      let fileUrl = "";
      if (recordFile) {
        // ask backend for presigned upload URL
        const { uploadUrl, fileUrl: uploadedFileUrl } = await presignUpload({
          filename: recordFile.name,
          contentType: recordFile.type,
        });

        // upload to S3 directly
        await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": recordFile.type },
          body: recordFile,
        });

        fileUrl = uploadedFileUrl;
      }

      // attach fileUrl in the blockchain payload
      const payload = {
        ...recordForm,
        documentUri: fileUrl,
      };

      const res = await addRecord(payload);
      setMsg("✅ " + (res?.message || "Record added successfully"));
      setRecordForm((prev) => ({
        ...prev,
        diagnosis: "",
        prescription: "",
      }));
      setRecordFile(null);
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message || "";
      // Patient not found (chaincode)
      if (errorMsg.includes("Patient") && errorMsg.includes("not found")) {
        const match = errorMsg.match(/Patient .+ not found/);
        setMsg("❌ " + (match?.[0] || "Patient not found"));
      } else if (errorMsg.includes("Doctor") && errorMsg.includes("is not authorized for patient")) {
        // Authorization error
        const match = errorMsg.match(/Doctor .+ is not authorized for patient .+/);
        setMsg("❌ " + (match?.[0] || errorMsg));
      } else {
        setMsg("❌ " + (errorMsg || "Error adding record"));
      }
    }
  }
  async function fetchRecords() {
    setMsg("");
    try {
  // pass doctorId and userId (use same identity for both here)
  const doctorId = getUser();
  const res = await getAllRecordsByPatientId(doctorId, doctorId, lookupPatientId);
      setRecords(res?.data || []);
      setMsg("✅ Records loaded");
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message || "";
      // Patient not found
      if (errorMsg.includes("Patient") && errorMsg.includes("not found")) {
        const match = errorMsg.match(/Patient .+ not found/);
        setMsg("❌ " + (match?.[0] || "Patient not found"));
      } else if (errorMsg.includes("Doctor") && errorMsg.includes("is not authorized for patient")) {
        const match = errorMsg.match(/Doctor .+ is not authorized for patient .+/);
        setMsg("❌ " + (match?.[0] || errorMsg));
      } else {
        setMsg("❌ " + (errorMsg || "Error fetching records"));
      }
    }
  }

  return (
    <>
      <TopBar />
      <div className="max-w-4xl mx-auto p-6">
        <h2 className="text-2xl font-semibold mb-4">Doctor Dashboard</h2>
        <div className="bg-white shadow rounded p-4 mb-6">
          <h3 className="font-medium mb-3">Register / Update Profile</h3>
          <div className="grid grid-cols-2 gap-3">
            <input className="border p-2 rounded" placeholder="Name" value={reg.name} onChange={(e) => setReg({ ...reg, name: e.target.value })} />
            <input className="border p-2 rounded" placeholder="DOB (dd-mm-yyyy)" value={reg.dob} onChange={(e) => setReg({ ...reg, dob: e.target.value })} />
            <input className="border p-2 rounded" placeholder="City" value={reg.city} onChange={(e) => setReg({ ...reg, city: e.target.value })} />
            <input className="border p-2 rounded" placeholder="Primary Doctor ID (optional)" value={reg.doctorId} onChange={(e) => setReg({ ...reg, doctorId: e.target.value })} />
          </div>
          <button onClick={submitRegistration} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">Save</button>
        </div>

        {/* 🔐 Display Patient Credentials */}
        {patientCredentials && (
          <div className="bg-green-50 border border-green-300 rounded p-4 mb-6">
            <button
              onClick={() => setShowCredentials(!showCredentials)}
              className="font-semibold text-green-700 mb-3 flex items-center gap-2"
            >
              {showCredentials ? "▼" : "▶"} 🔐 Patient Credentials (Save Securely)
            </button>
            {showCredentials && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Private Key:</label>
                  <textarea
                    readOnly
                    value={patientCredentials.privateKey}
                    className="w-full h-32 border p-2 rounded text-xs bg-white font-mono"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(patientCredentials.privateKey)}
                    className="mt-2 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                  >
                    📋 Copy Private Key
                  </button>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Certificate:</label>
                  <textarea
                    readOnly
                    value={patientCredentials.certificate}
                    className="w-full h-24 border p-2 rounded text-xs bg-white font-mono"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(patientCredentials.certificate)}
                    className="mt-2 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                  >
                    📋 Copy Certificate
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="bg-white shadow rounded p-4 mb-6">
          <h3 className="font-medium mb-3">Add Clinical Record</h3>
          <div className="grid grid-cols-2 gap-3">
            <input className="border p-2 rounded" placeholder="Patient ID" value={recordForm.patientId} onChange={(e) => setRecordForm({ ...recordForm, patientId: e.target.value })} />
            <input className="border p-2 rounded" placeholder="Diagnosis" value={recordForm.diagnosis} onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })} />
            <input className="border p-2 rounded col-span-2" placeholder="Prescription" value={recordForm.prescription} onChange={(e) => setRecordForm({ ...recordForm, prescription: e.target.value })} />
            <div className="col-span-2">
              <label className="block mb-1 text-sm text-gray-600">
                Attach medical file (PDF, scan, image)
              </label>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) =>
                  setRecordFile(e.target.files?.[0] || null)
                }
                className="border p-2 rounded w-full"
              />
              {recordFile && (
                <p className="text-xs text-gray-600 mt-1">
                  Selected: {recordFile.name}
                </p>
              )}
            </div>

          </div>
          <button onClick={submitRecord} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">Add Record</button>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
        </div>

        <div className="bg-white shadow rounded p-4">
          <h3 className="font-medium mb-3">View Patient Records</h3>
          <div className="flex gap-2">
            <input className="border p-2 rounded flex-1" placeholder="Patient ID" value={lookupPatientId} onChange={(e) => setLookupPatientId(e.target.value)} />
            <button onClick={fetchRecords} className="px-4 py-2 bg-green-600 text-white rounded">Fetch</button>
          </div>
          <ul className="mt-4 space-y-2">
            {records.map((r, i) => (
              <li key={i} className="border rounded p-3 text-sm bg-white shadow-sm">
                <div><b>Record:</b> {r.recordId}</div>
                <div><b>Diagnosis:</b> {r.diagnosis}</div>
                <div><b>Prescription:</b> {r.prescription}</div>
                <div><b>By:</b> {r.doctorId}</div>
                <div><b>Time:</b> {r.timestamp}</div>

                {/* ✅ Only show file if exists */}
                {r.documentUri && (
                  <div className="mt-2">
                    <b>Attached File:</b>{" "}
                    <a
                      href={r.documentUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline"
                    >
                      View Document
                    </a>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
