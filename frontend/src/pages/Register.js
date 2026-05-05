// ============================================================
// src/pages/Register.js — REGISTRATION PAGE (unchanged)
// ============================================================
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";

const ROLES = ["Admin", "Technician", "Scientist", "Student", "Lab Manager", "Operator"];

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", email: "", password: "", confirmPassword: "", mobile: "", role: "" });
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    if (formData.username.length < 4) { setMessage("Username must be at least 4 characters"); setIsError(true); setLoading(false); return; }
    if (!/^\S+@\S+\.\S+$/.test(formData.email)) { setMessage("Invalid email format"); setIsError(true); setLoading(false); return; }
    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
    if (!passRegex.test(formData.password)) { setMessage("Password must have 8+ chars, uppercase, lowercase, number & special char"); setIsError(true); setLoading(false); return; }
    if (formData.password !== formData.confirmPassword) { setMessage("Passwords do not match"); setIsError(true); setLoading(false); return; }
    if (!/^[0-9]{10}$/.test(formData.mobile)) { setMessage("Mobile must be exactly 10 digits"); setIsError(true); setLoading(false); return; }
    if (!formData.role) { setMessage("Please select a role"); setIsError(true); setLoading(false); return; }
    try {
      const res = await api.post("/api/users/register", formData);
      setMessage(res.data.message);
      setIsError(false);
      setFormData({ username: "", email: "", password: "", confirmPassword: "", mobile: "", role: "" });
    } catch (err) {
      setMessage(err.response?.data?.message || "Registration failed");
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex justify-center py-4 sm:py-8 px-4">
      <div className="bg-white w-full max-w-lg p-6 sm:p-8 rounded-2xl shadow-xl mx-4">
        <h2 className="text-2xl font-bold text-center text-blue-900 mb-6">Create Account</h2>
        {message && <p className={`text-sm text-center mb-4 p-2 rounded-lg ${isError ? "text-red-600 bg-red-50" : "text-green-700 bg-green-50"}`}>{message}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text"     name="username"        placeholder="Username"         value={formData.username}        onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <input type="email"    name="email"           placeholder="Email Address"    value={formData.email}           onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <input type="password" name="password"        placeholder="Password"         value={formData.password}        onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <input type="password" name="confirmPassword" placeholder="Confirm Password" value={formData.confirmPassword} onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <input type="text"     name="mobile"          placeholder="Mobile Number"    value={formData.mobile}          onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
          <select name="role" value={formData.role} onChange={handleChange} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required>
            <option value="">Select Role</option>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <button type="submit" disabled={loading} className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition disabled:opacity-50">
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>
        <p className="text-center mt-5 text-sm text-gray-600">
          Already have an account?{" "}
          <span onClick={() => navigate("/")} className="text-blue-900 font-semibold cursor-pointer hover:underline">Login</span>
        </p>
      </div>
    </div>
  );
}

export default Register;
