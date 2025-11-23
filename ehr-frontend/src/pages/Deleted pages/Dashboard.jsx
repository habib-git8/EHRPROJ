import React from "react";

export default function Dashboard({ user }) {
  const handleLogout = () => {
    localStorage.removeItem("ehr_token");
    localStorage.removeItem("ehr_user");
    window.location.reload();
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-blue-700">Welcome, {user.userId}</h1>
      <p className="mt-2 text-gray-600">Role: {user.mspId}</p>

      <button
        onClick={handleLogout}
        className="mt-4 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded"
      >
        Logout
      </button>

      <div className="mt-6">
        <h2 className="text-lg font-semibold mb-2">Your Token:</h2>
        <textarea
          className="w-full border border-gray-300 p-2 rounded text-xs text-gray-700"
          value={localStorage.getItem("ehr_token")}
          readOnly
          rows="5"
        />
      </div>
    </div>
  );
}
