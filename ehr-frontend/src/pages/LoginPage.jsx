import React, { useState } from "react";
import axios from "axios";
import { saveSession } from "../auth";
import { useNavigate } from "react-router-dom";

export default function LoginPage({ onLogin }) {
  const [userId, setUserId] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleLogin = async () => {
    setLoading(true);
    setMessage("");

    // Basic validation
    if (!userId || !privateKey) {
      setMessage("❌ Please enter both User ID and Private Key");
      setLoading(false);
      return;
    }

    try {
      // Ensure private key is properly formatted
      // before sending
      let formattedKey = privateKey.trim();

      // If the key contains literal backslash sequences like "\r\n" (two chars), convert them
      formattedKey = formattedKey.replace(/\\r/g, '').replace(/\\n/g, '\n');

      // Normalize CRLF -> LF
      formattedKey = formattedKey.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

      // Optionally: if user pasted only base64 without PEM headers, wrap it
      if (!formattedKey.includes('-----BEGIN')) {
        const base64 = formattedKey.replace(/\s+/g, '');
        formattedKey = `-----BEGIN PRIVATE KEY-----\n${base64.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----`;
      }

      // send the normalized formattedKey
      const response = await axios.post("http://localhost:5000/login", {
        userId,
        privateKey: formattedKey,
      });

      if (response.data.success) {
        saveSession({
          token: response.data.token,
          userId: response.data.userId,
          role: response.data.role
        });
        setMessage("✅ Login successful!");

        // Navigate based on role
        const role = response.data.role;
        console.log('Logged in as role:', role);
        if (role === "hospital") navigate("/hospital");
        else if (role === "doctor") navigate("/doctor");
        else if (role === "patient") navigate("/patient");
        else if (role === "admin") navigate("/admin");
        // else navigate("/");
      } else {
        setMessage("❌ " + response.data.message);
      }
    } catch (error) {
      console.error("Login error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Login failed";
      setMessage("❌ " + errorMessage);

      // Show detailed error in console for debugging
      if (error.response?.data?.details) {
        console.error("Server error details:", error.response.data.details);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-6">
      <div className="bg-white shadow-md rounded-lg p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6 text-center text-blue-700">
          🏥 EHR Network Login
        </h1>

        <label className="block mb-2 text-sm font-medium">User ID</label>
        <input
          type="text"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="e.g. Doctor-Habib01"
          className="w-full border border-gray-300 rounded p-2 mb-4"
        />

        <label className="block mb-2 text-sm font-medium">
          Private Key (PEM or Base64)
        </label>
        <textarea
          value={privateKey}
          onChange={(e) => setPrivateKey(e.target.value)}
          placeholder="Paste your private key here..."
          rows="6"
          className="w-full border border-gray-300 rounded p-2 font-mono text-sm"
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 mt-4 rounded transition"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {message && (
          <p
            className={`mt-4 text-center ${message.includes("✅") ? "text-green-600" : "text-red-600"
              }`}
          >
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
