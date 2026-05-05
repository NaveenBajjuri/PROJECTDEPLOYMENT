// ============================================================
// src/pages/AdminDashboard.js — ADMIN DASHBOARD
// UPDATED: Fetches profile for Navbar avatar
// FIXED: approveUser/rejectUser have error handling
// FIXED: dcdc/imu/calibration navigation now works
// ADDED: Users management with search and role change
// ============================================================

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api from "../api/api";

const ROLES = ["Admin", "Technician", "Scientist", "Student", "Lab Manager", "Operator"];

function AdminDashboard() {
  const navigate = useNavigate();

  const [activeModule, setActiveModule] = useState("home");
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Users management state
  const [allUsers, setAllUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersMsg, setUsersMsg] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [roleChanging, setRoleChanging] = useState({});
  const [selectedRoles, setSelectedRoles] = useState({});

  // Fetch own profile for Navbar avatar
  useEffect(() => {
    api
      .get("/api/profile/me")
      .then((res) => setUser(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeModule === "approvals") fetchPendingUsers();
    if (activeModule === "users") fetchAllUsers();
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

  const fetchAllUsers = async () => {
    setUsersLoading(true);
    setUsersMsg("");
    try {
      const res = await api.get("/api/users/");
      setAllUsers(res.data);
      // Initialize selectedRoles with current roles
      const roles = {};
      res.data.forEach((u) => { roles[u._id] = u.role; });
      setSelectedRoles(roles);
    } catch (err) {
      setUsersMsg("❌ Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  };

  const changeRole = async (id) => {
    const newRole = selectedRoles[id];
    setRoleChanging((prev) => ({ ...prev, [id]: true }));
    setUsersMsg("");
    try {
      await api.put(`/api/users/change-role/${id}`, { role: newRole });
      setUsersMsg(`✅ Role updated successfully`);
      // Optimistically update allUsers state so button disables correctly
      setAllUsers((prev) =>
        prev.map((u) => (u._id === id ? { ...u, role: newRole } : u))
      );
      // Also refresh from server to confirm
      await fetchAllUsers();
    } catch (err) {
      setUsersMsg(err.response?.data?.message || "❌ Failed to change role");
    } finally {
      setRoleChanging((prev) => ({ ...prev, [id]: false }));
    }
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      u.username?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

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
    if (module === "ins")         { navigate("/ins");         return; }
    if (module === "dcdc")        { navigate("/dcdc");        return; }
    if (module === "imu")         { navigate("/imu");         return; }
    if (module === "calibration") { navigate("/calibration"); return; }
    if (module === "vendor")      { navigate("/vendor");      return; }
    if (module === "demands")     { navigate("/demands");     return; }
    setActiveModule(module);
  };

  const statusBadge = (status) => {
    const map = {
      approved: "bg-green-100 text-green-800",
      pending:  "bg-yellow-100 text-yellow-800",
      rejected: "bg-red-100 text-red-800",
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-600"}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} title="RCI Admin Portal" user={user} />
      <div className="flex flex-1">
        <Sidebar
          activeModule={activeModule}
          onModuleClick={handleModuleClick}
          isAdmin={true}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
        <div className="min-w-0 flex-1 bg-gray-100 p-4 md:p-10">
          {activeModule === "home" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white shadow-2xl rounded-2xl px-6 py-10 sm:px-16 sm:py-14 text-center max-w-3xl w-full">
                <div className="w-16 h-16 bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-white text-2xl font-black">RCI</span>
                </div>
                <h2 className="text-4xl font-bold text-blue-900 mb-3">
                  Welcome, Admin
                </h2>
                <p className="text-gray-500">
                  Manage users and INS data from the sidebar
                </p>
              </div>
            </div>
          )}

          {activeModule === "approvals" && (
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-900 mb-6">
                Pending Approvals
              </h2>
              {msg && (
                <p
                  className={`mb-4 text-sm font-medium ${msg.startsWith("❌") ? "text-red-500" : "text-gray-600"}`}
                >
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
                    <div
                      key={u._id}
                      className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 text-sm">
                        <p>
                          <span className="font-semibold text-gray-600">Username:</span>{" "}
                          {u.username}
                        </p>
                        <p>
                          <span className="font-semibold text-gray-600">Email:</span>{" "}
                          {u.email}
                        </p>
                        <p>
                          <span className="font-semibold text-gray-600">Mobile:</span>{" "}
                          {u.mobile}
                        </p>
                        <p>
                          <span className="font-semibold text-gray-600">Role:</span>
                          <span className="ml-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs">
                            {u.role}
                          </span>
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => approveUser(u._id)}
                          className="bg-green-500 text-white px-5 py-2 rounded-lg hover:bg-green-600 transition text-sm font-medium"
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => rejectUser(u._id)}
                          className="bg-red-500 text-white px-5 py-2 rounded-lg hover:bg-red-600 transition text-sm font-medium"
                        >
                          ✗ Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeModule === "users" && (
            <div className="max-w-5xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-900 mb-6">User Management</h2>

              {/* Search Bar */}
              <div className="mb-5 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">🔍</span>
                <input
                  type="text"
                  placeholder="Search by username or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                />
              </div>

              {usersMsg && (
                <p className={`mb-4 text-sm font-medium ${usersMsg.startsWith("❌") ? "text-red-500" : "text-green-600"}`}>
                  {usersMsg}
                </p>
              )}

              {usersLoading ? (
                <p className="text-gray-500">Loading users...</p>
              ) : filteredUsers.length === 0 ? (
                <div className="bg-white p-8 rounded-xl shadow text-center">
                  <p className="text-4xl mb-3">👥</p>
                  <p className="text-gray-500 font-medium">No users found</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[700px]">
                      <thead className="bg-blue-900 text-white">
                        <tr>
                          <th className="px-4 py-3 text-left font-semibold">Username</th>
                          <th className="px-4 py-3 text-left font-semibold">Email</th>
                          <th className="px-4 py-3 text-left font-semibold">Mobile</th>
                          <th className="px-4 py-3 text-left font-semibold">Status</th>
                          <th className="px-4 py-3 text-left font-semibold">Role</th>
                          <th className="px-4 py-3 text-center font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredUsers.map((u) => (
                          <tr key={u._id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3 font-medium text-gray-800">{u.username}</td>
                            <td className="px-4 py-3 text-gray-600">{u.email}</td>
                            <td className="px-4 py-3 text-gray-600">{u.mobile}</td>
                            <td className="px-4 py-3">{statusBadge(u.status)}</td>
                            <td className="px-4 py-3">
                              <select
                                value={selectedRoles[u._id] || u.role}
                                onChange={(e) =>
                                  setSelectedRoles((prev) => ({ ...prev, [u._id]: e.target.value }))
                                }
                                className="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                              >
                                {ROLES.map((r) => (
                                  <option key={r} value={r}>{r}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={() => changeRole(u._id)}
                                disabled={roleChanging[u._id] || selectedRoles[u._id] === u.role}
                                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  roleChanging[u._id] || selectedRoles[u._id] === u.role
                                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                    : "bg-blue-700 text-white hover:bg-blue-800"
                                }`}
                              >
                                {roleChanging[u._id] ? "Saving..." : "Update Role"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                    Showing {filteredUsers.length} of {allUsers.length} users
                  </div>
                </div>
              )}
            </div>
          )}

          {activeModule !== "home" &&
            activeModule !== "approvals" &&
            activeModule !== "users" &&
            activeModule !== "ins" &&
            activeModule !== "dcdc" &&
            activeModule !== "imu" &&
            activeModule !== "calibration" && (
              <div className="flex items-center justify-center h-full">
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="text-5xl mb-4">🚧</div>
                  <h3 className="text-2xl font-bold text-gray-700 mb-2">
                    {activeModule.toUpperCase()} Module
                  </h3>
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
