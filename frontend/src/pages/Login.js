// ============================================================
// src/pages/Login.js — LOGIN PAGE (unchanged)
// ============================================================
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [message,  setMessage]  = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const res = await api.post("/api/users/login", formData);
      localStorage.setItem("token", res.data.token);
      if (res.data.role === "Admin") navigate("/admin");
      else navigate("/dashboard");
    } catch (err) {
      setMessage(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex justify-center pt-6 sm:pt-10 px-4">
      <div className="bg-white w-full max-w-sm p-6 sm:p-8 rounded-2xl shadow-xl mx-4">
        <h2 className="text-2xl font-bold text-center text-blue-900 mb-6">Login</h2>
        {message && <p className="text-red-500 text-sm text-center mb-4 bg-red-50 p-2 rounded-lg">{message}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" name="username" placeholder="Username" value={formData.username} onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <button type="submit" disabled={loading} className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition disabled:opacity-50">
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
        <p className="text-center mt-5 text-sm text-gray-600">
          Don't have an account?{" "}
          <span onClick={() => navigate("/signup")} className="text-blue-900 font-semibold cursor-pointer hover:underline">Signup</span>
        </p>
      </div>
    </div>
  );
}

export default Login;
