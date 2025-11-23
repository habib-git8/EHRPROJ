import { clearSession, getUser, getRole } from "../auth";
import { useNavigate } from "react-router-dom";

export default function TopBar() {
  const nav = useNavigate();
  const user = getUser();
  const role = getRole();

  return (
    <div className="w-full bg-white shadow p-3 flex justify-between items-center">
      <div className="font-semibold">🏥 EHR Network</div>
      <div className="text-sm text-gray-600">User: {user} · Role: {role}</div>
      <button
        onClick={() => { clearSession(); nav("/login"); }}
        className="px-3 py-1 rounded bg-red-600 text-white"
      >
        Logout
      </button>
    </div>
  );
}
