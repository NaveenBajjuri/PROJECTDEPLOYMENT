// ============================================================
// src/pages/AdminDashboard.js — ADMIN DASHBOARD
// UPDATED: Fetches profile for Navbar avatar
// FIXED: approveUser/rejectUser have error handling
// ============================================================

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api     from "../api/api";

function AdminDashboard() {
  const navigate = useNavigate();

  const [activeModule, setActiveModule] = useState("home");
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [msg,          setMsg]          = useState("");
  const [user,         setUser]         = useState(null);

  // Fetch own profile for Navbar avatar
  useEffect(() => {
    api.get("/api/profile/me")
      .then((res) => setUser(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeModule === "approvals") fetchPendingUsers();
  }, [activeModule]);

  const fetchPendingUsers = async () => {
    setLoading(true);
    setMsg("");
    try {
      const res = await api.get("/api/users/pending");
      setPendingUsers(res.data);
    } catch (err) {
      setMsg("❌ Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const approveUser = async (id) => {
    try {
      await api.put(`/api/users/approve/${id}`);
      fetchPendingUsers();
    } catch (err) {
      setMsg(err.response?.data?.message || "❌ Failed to approve user");
    }
  };

  const rejectUser = async (id) => {
    try {
      await api.put(`/api/users/reject/${id}`);
      fetchPendingUsers();
    } catch (err) {
      setMsg(err.response?.data?.message || "❌ Failed to reject user");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleModuleClick = (module) => {
    setActiveModule(module);
    if (module === "ins") navigate("/ins");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} title="RCI Admin Portal" user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule={activeModule} onModuleClick={handleModuleClick} isAdmin={true} />
        <div className="flex-1 bg-gray-100 p-10">

          {activeModule === "home" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white shadow-2xl rounded-2xl px-16 py-14 text-center max-w-3xl w-full">
                <div className="w-16 h-16 bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-white text-2xl font-black">RCI</span>
                </div>
                <h2 className="text-4xl font-bold text-blue-900 mb-3">Welcome, Admin</h2>
                <p className="text-gray-500">Manage users and INS data from the sidebar</p>
              </div>
            </div>
          )}

          {activeModule === "approvals" && (
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-900 mb-6">Pending Approvals</h2>
              {msg && (
                <p className={`mb-4 text-sm font-medium ${msg.startsWith("❌") ? "text-red-500" : "text-gray-600"}`}>
                  {msg}
                </p>
              )}
              {loading ? (
                <p className="text-gray-500">Loading...</p>
              ) : pendingUsers.length === 0 ? (
                <div className="bg-white p-8 rounded-xl shadow text-center">
                  <p className="text-4xl mb-3">✅</p>
                  <p className="text-gray-500 font-medium">No pending users</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingUsers.map((u) => (
                    <div key={u._id} className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition">
                      <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                        <p><span className="font-semibold text-gray-600">Username:</span> {u.username}</p>
                        <p><span className="font-semibold text-gray-600">Email:</span> {u.email}</p>
                        <p><span className="font-semibold text-gray-600">Mobile:</span> {u.mobile}</p>
                        <p><span className="font-semibold text-gray-600">Role:</span>
                          <span className="ml-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs">{u.role}</span>
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <button onClick={() => approveUser(u._id)} className="bg-green-500 text-white px-5 py-2 rounded-lg hover:bg-green-600 transition text-sm font-medium">✓ Approve</button>
                        <button onClick={() => rejectUser(u._id)}  className="bg-red-500 text-white px-5 py-2 rounded-lg hover:bg-red-600 transition text-sm font-medium">✗ Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeModule !== "home" && activeModule !== "approvals" && activeModule !== "ins" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <div className="text-5xl mb-4">🚧</div>
                <h3 className="text-2xl font-bold text-gray-700 mb-2">{activeModule.toUpperCase()} Module</h3>
                <p className="text-gray-500">Under development</p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
