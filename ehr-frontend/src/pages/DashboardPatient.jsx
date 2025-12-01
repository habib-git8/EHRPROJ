import { useState } from "react";
import TopBar from "../components/TopBar";
import {  grantAccess, getAllRecordsByPatientId } from "../api";
import { getUser } from "../auth";

export default function DashboardPatient() {
  const patientId = getUser(); // we assume wallet/userId = patientId

  const [grantDoctor, setGrantDoctor] = useState("");
  const [lookupDoctorId, setLookupDoctorId] = useState("");
  const [records, setRecords] = useState([]);
  const [msg, setMsg] = useState("");



  async function submitGrant() {
    setMsg("");
    try {
      const payload = {
        adminId: "hospitalAdmin",      // Required admin ID
        doctorIdToGrant: grantDoctor,  // Doctor to grant access to
        patientId: patientId,          // Current patient's ID
        userId: patientId              // Same as patientId for patient operations
      };
      const res = await grantAccess(payload);
      setMsg("✅ " + (res?.message || "Access granted to " + grantDoctor));
    } catch (e) {
      setMsg("❌ " + (e.response?.data?.message || e.message));
    }
  }

  async function fetchMine() {
    setMsg("");
    try {
      // allow an optional doctorId to be supplied (falls back to patientId)
      const doctorIdToUse = lookupDoctorId && lookupDoctorId.trim() !== "" ? lookupDoctorId.trim() : patientId;
      // API signature: getAllRecordsByPatientId(doctorId, userId, patientId)
      const res = await getAllRecordsByPatientId(doctorIdToUse, patientId, patientId);
      setRecords(res?.data || []);
      setMsg("✅ Records loaded");
    } catch (e) {
      setMsg("❌ " + (e.response?.data?.message || e.message));
    }
  }

  return (
    <>
      <TopBar />
      <div className="max-w-4xl mx-auto p-6">
        <h2 className="text-2xl font-semibold mb-4">Patient Dashboard</h2>

        

        <div className="bg-white shadow rounded p-4 mb-6">
          <h3 className="font-medium mb-3">Grant Doctor Access</h3>
          <div className="flex gap-2">
            <input className="border p-2 rounded flex-1" placeholder="Doctor ID (to grant)" value={grantDoctor} onChange={(e)=>setGrantDoctor(e.target.value)}/>
            <button onClick={submitGrant} className="px-4 py-2 bg-green-600 text-white rounded">Grant</button>
          </div>
        </div>

        <div className="bg-white shadow rounded p-4">
          <h3 className="font-medium mb-3">My Records</h3>
          <div className="flex gap-2 items-center mb-3">
            <input
              className="border p-2 rounded flex-1"
              placeholder="Doctor ID (optional)"
              value={lookupDoctorId}
              onChange={(e) => setLookupDoctorId(e.target.value)}
            />
            <button onClick={fetchMine} className="px-4 py-2 bg-gray-800 text-white rounded">Load My Records</button>
          </div>
          <ul className="mt-4 space-y-2">
            {records.map((r, i) => (
              <li key={i} className="border rounded p-3 text-sm">
                <div><b>Diagnosis:</b> {r.diagnosis}</div>
                <div><b>Prescription:</b> {r.prescription}</div>
                <div><b>Doctor:</b> {r.doctorId}</div>
                <div><b>When:</b> {r.timestamp}</div>
              </li>
            ))}
          </ul>
        </div>

        {msg && <p className="mt-4 text-sm">{msg}</p>}
      </div>
    </>
  );
}
