import { Navigate } from "react-router-dom";
import { getRole } from "../auth";

export default function RoleGuard({ allow, children }) {
  const role = getRole();           // 'hospital' | 'doctor' | 'patient'
  if (!allow.includes(role)) return <Navigate to="/login" replace />;
  return children;
}
