import axios from "axios";
import { getToken } from "./auth";

export const API = axios.create({
  baseURL: "http://localhost:5000",
});

// attach token for protected endpoints
API.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// -------- Auth --------
export async function login({ userId, privateKey }) {
  const res = await API.post("/login", { userId, privateKey });
  return res.data;
}

// -------- Hospital (admin) only --------
export async function onboardDoctor(payload) {
  // expects: { userId(hospital admin), doctorId, name, hospitalName, city }
  const res = await API.post("/onboardDoctor", payload);
  return res.data;
}

// -------- Patient actions --------
export async function registerPatient(payload) {
  // expects: { adminId, doctorId, userId(patientId), name, dob, city }
  const res = await API.post("/registerPatient", payload);
  return res.data;
}

export async function grantAccess(payload) {
  // expects: { adminId, doctorIdToGrant, patientId, userId }
  const res = await API.post("/grantAccess", payload);
  return res.data;
}

// -------- Doctor actions --------
export async function addRecord(payload) {
  // expects: { patientId, diagnosis, prescription }
  const res = await API.post("/addRecord", payload);
  return res.data;
}

// doctorId: identity performing access check
// userId: identity used to query chaincode (defaults to doctorId when not provided)
export async function getAllRecordsByPatientId(doctorId, userIdOrPatientId, maybePatientId) {
  // Support two calling styles:
  // - getAllRecordsByPatientId(doctorId, patientId)
  // - getAllRecordsByPatientId(doctorId, userId, patientId)
  let doctor = doctorId;
  let userId;
  let patientId;

  if (maybePatientId === undefined) {
    // called with (doctorId, patientId)
    userId = doctorId;
    patientId = userIdOrPatientId;
  } else {
    // called with (doctorId, userId, patientId)
    userId = userIdOrPatientId;
    patientId = maybePatientId;
  }

  const res = await API.post("/getAllRecordsByPatientId", { doctorId: doctor, userId, patientId });
  return res.data;
}
export async function onboardHospital(payload) {
  const res = await API.post("/onboardHospital", payload);
  return res.data;
}
export async function presignUpload({ filename, contentType }) {
  const res = await API.post("/s3/presign", { filename, contentType });
  return res.data; // { uploadUrl, fileUrl }
}