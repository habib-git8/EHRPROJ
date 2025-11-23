import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage.jsx"; // your existing page (use my small tweak below)
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import RoleGuard from "./components/RoleGuard.jsx";
import DashboardHospital from "./pages/DashboardHospital.jsx";
import DashboardDoctor from "./pages/DashboardDoctor.jsx";
import DashboardPatient from "./pages/DashboardPatient.jsx";
import { getRole } from "./auth";
import DashboardRootAdmin from "./pages/DashboardRootAdmin.jsx";

export default function App() {
  const role = getRole();

  // after login, send user to their dashboard
  const Home = () => {
    if (!role) return <Navigate to="/login" replace />;
    if (role === "hospital") return <Navigate to="/hospital" replace />;
    if (role === "doctor")   return <Navigate to="/doctor" replace />;
    if (role === "patient")  return <Navigate to="/patient" replace />;
    if (role === "admin") return <Navigate to="/admin" replace />;
    return <Navigate to="/login" replace />;
  };

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/hospital"
        element={
          <ProtectedRoute>
            <RoleGuard allow={["hospital"]}>
              <DashboardHospital />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
  path="/admin"
  element={
    <ProtectedRoute>
      <RoleGuard allow={["admin"]}>
        <DashboardRootAdmin />
      </RoleGuard>
    </ProtectedRoute>
  }
/>
      <Route
        path="/doctor"
        element={
          <ProtectedRoute>
            <RoleGuard allow={["doctor"]}>
              <DashboardDoctor />
            </RoleGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient"
        element={
          <ProtectedRoute>
            <RoleGuard allow={["patient"]}>
              <DashboardPatient />
            </RoleGuard>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
