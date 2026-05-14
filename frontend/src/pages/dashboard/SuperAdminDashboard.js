// ============================================================
// pages/dashboard/SuperAdminDashboard.js — SUPER ADMIN DASHBOARD
// REFACTORED: useReducer (saReducer) replaces all useState/useCallback
// All functionality preserved exactly
// ============================================================

import React, { useReducer, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { clearToken } from "../../utils/tokenUtils";
import Navbar from "../../components/Navbar";
import api from "../../api/api";
import { SUPERADMIN_ASSIGNABLE_ROLES } from "../../constants";
import { saReducer, saInitialState, SA_ACTIONS } from "../../reducers/dashboardReducer";

// --- SVG Icon helper ------------------------------------------
const Icon = ({ d, className = "w-5 h-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

function StatCard({ label, value, color, icon }) {
  return (
    <div className={`bg-white rounded-2xl shadow p-6 flex items-center gap-4 border-l-4 ${color}`}>
      <div className="text-3xl">{icon}</div>
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-3xl font-bold text-gray-800">{value ?? "—"}</p>
      </div>
    </div>
  );
}

function RoleBadge({ role }) {
  const colors = {
    SuperAdmin: "bg-red-100 text-red-800",
    Admin: "bg-blue-100 text-blue-800",
    Technician: "bg-green-100 text-green-800",
    Scientist: "bg-purple-100 text-purple-800",
    Student: "bg-yellow-100 text-yellow-800",
    "Lab Manager": "bg-orange-100 text-orange-800",
    Operator: "bg-gray-100 text-gray-800",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[role] || "bg-gray-100 text-gray-700"}`}
    >
      {role}
    </span>
  );
}

function StatusBadge({ status }) {
  const colors = {
    approved: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    rejected: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[status] || "bg-gray-100 text-gray-700"}`}
    >
      {status}
    </span>
  );
}

const SIDEBAR_ITEMS = [
  {
    key: "home",
    label: "Dashboard",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    key: "create-admin",
    label: "Create Admin",
    icon: "M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z",
  },
  {
    key: "admins",
    label: "Manage Admins",
    icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  },
  {
    key: "users",
    label: "All Users",
    icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  },
  {
    key: "pending",
    label: "Pending Approvals",
    icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    key: "password",
    label: "Change Password",
    icon: "M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z",
  },
];

const TITLES = {
  home: "Super Admin Dashboard",
  "create-admin": "Create New Admin",
  admins: "Manage Admins",
  users: "All Users",
  pending: "Pending Approvals",
  password: "Change Password",
};

// ═════════════════════════════════════════════════════════════
function SuperAdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [state, dispatch] = useReducer(saReducer, saInitialState(location.state));
  const {
    activeModule,
    saUser,
    stats,
    admins,
    adminsLoading,
    adminsMsg,
    deleteConfirm,
    createForm,
    creating,
    createMsg,
    createIsError,
    showPassword,
    allUsers,
    usersLoading,
    usersMsg,
    userSearch,
    selectedRoles,
    roleChanging,
    pendingUsers,
    pendingLoading,
    pendingMsg,
    actionLoading,
    pwdForm,
    pwdMsg,
    pwdIsError,
    pwdLoading,
    showPwds,
  } = state;

  const setModule = (mod) => dispatch({ type: SA_ACTIONS.SET_ACTIVE_MODULE, payload: mod });

  const handleLogout = () => {
    clearToken();
    navigate("/");
  };

  // -- Fetch stats ---------------------------------------------
  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get("/api/superadmin/stats");
      dispatch({ type: SA_ACTIONS.SET_STATS, payload: res.data });
    } catch (_) {}
  }, []);

  // -- Fetch admins --------------------------------------------
  const fetchAdmins = useCallback(async () => {
    dispatch({ type: SA_ACTIONS.SET_ADMINS_LOADING, payload: true });
    dispatch({ type: SA_ACTIONS.SET_ADMINS_MSG, payload: "" });
    try {
      const res = await api.get("/api/superadmin/admins");
      dispatch({ type: SA_ACTIONS.SET_ADMINS, payload: res.data });
    } catch {
      dispatch({ type: SA_ACTIONS.SET_ADMINS_MSG, payload: "X Failed to load admins." });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_ADMINS_LOADING, payload: false });
    }
  }, []);

  // -- Fetch all users -----------------------------------------
  const fetchAllUsers = useCallback(async () => {
    dispatch({ type: SA_ACTIONS.SET_USERS_LOADING, payload: true });
    dispatch({ type: SA_ACTIONS.SET_USERS_MSG, payload: "" });
    try {
      const res = await api.get("/api/superadmin/users");
      dispatch({ type: SA_ACTIONS.SET_ALL_USERS, payload: res.data });
      const roles = {};
      res.data.forEach((u) => {
        roles[u._id] = u.role;
      });
      dispatch({ type: SA_ACTIONS.SET_SELECTED_ROLES, payload: roles });
    } catch {
      dispatch({ type: SA_ACTIONS.SET_USERS_MSG, payload: "X Failed to load users." });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_USERS_LOADING, payload: false });
    }
  }, []);

  // -- Fetch pending users -------------------------------------
  const fetchPendingUsers = useCallback(async () => {
    dispatch({ type: SA_ACTIONS.SET_PENDING_LOADING, payload: true });
    dispatch({ type: SA_ACTIONS.SET_PENDING_MSG, payload: "" });
    try {
      const res = await api.get("/api/superadmin/users/pending");
      dispatch({ type: SA_ACTIONS.SET_PENDING_USERS, payload: res.data });
    } catch {
      dispatch({ type: SA_ACTIONS.SET_PENDING_MSG, payload: "X Failed to load pending users." });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_PENDING_LOADING, payload: false });
    }
  }, []);

  // -- On mount ------------------------------------------------
  useEffect(() => {
    fetchStats();
    api
      .get("/api/profile/me")
      .then((r) => dispatch({ type: SA_ACTIONS.SET_USER, payload: r.data }))
      .catch(() => {});
    window.history.replaceState({}, document.title);
  }, [fetchStats]);

  // -- On module change ----------------------------------------
  useEffect(() => {
    if (activeModule === "admins") fetchAdmins();
    if (activeModule === "users") fetchAllUsers();
    if (activeModule === "pending") fetchPendingUsers();
    if (activeModule === "create-admin") {
      dispatch({ type: SA_ACTIONS.SET_CREATE_MSG, payload: "" });
      dispatch({ type: SA_ACTIONS.SET_CREATE_IS_ERROR, payload: false });
    }
    if (activeModule === "password") {
      dispatch({ type: SA_ACTIONS.SET_PWD_MSG, payload: "" });
      dispatch({ type: SA_ACTIONS.SET_PWD_IS_ERROR, payload: false });
    }
  }, [activeModule, fetchAdmins, fetchAllUsers, fetchPendingUsers]);

  // -- Create admin --------------------------------------------
  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    dispatch({ type: SA_ACTIONS.SET_CREATING, payload: true });
    dispatch({ type: SA_ACTIONS.SET_CREATE_MSG, payload: "" });
    try {
      const res = await api.post("/api/superadmin/admins", createForm);
      dispatch({ type: SA_ACTIONS.SET_CREATE_MSG, payload: "OK " + res.data.message });
      dispatch({ type: SA_ACTIONS.SET_CREATE_IS_ERROR, payload: false });
      dispatch({
        type: SA_ACTIONS.SET_CREATE_FORM,
        payload: { username: "", email: "", password: "", mobile: "", fullName: "" },
      });
      fetchStats();
    } catch (err) {
      dispatch({
        type: SA_ACTIONS.SET_CREATE_MSG,
        payload: "X " + (err.response?.data?.message || "Failed to create admin."),
      });
      dispatch({ type: SA_ACTIONS.SET_CREATE_IS_ERROR, payload: true });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_CREATING, payload: false });
    }
  };

  // -- Delete admin --------------------------------------------
  const handleDeleteAdmin = async (id) => {
    try {
      const res = await api.delete(`/api/superadmin/admins/${id}`);
      dispatch({ type: SA_ACTIONS.SET_ADMINS_MSG, payload: "OK " + res.data.message });
      dispatch({ type: SA_ACTIONS.SET_DELETE_CONFIRM, payload: null });
      fetchAdmins();
      fetchStats();
    } catch (err) {
      dispatch({
        type: SA_ACTIONS.SET_ADMINS_MSG,
        payload: "X " + (err.response?.data?.message || "Failed to delete admin."),
      });
      dispatch({ type: SA_ACTIONS.SET_DELETE_CONFIRM, payload: null });
    }
  };

  // -- Change user role ----------------------------------------
  const handleRoleChange = async (userId) => {
    dispatch({ type: SA_ACTIONS.SET_ROLE_CHANGING, payload: { [userId]: true } });
    dispatch({ type: SA_ACTIONS.SET_USERS_MSG, payload: "" });
    try {
      await api.put(`/api/superadmin/users/${userId}/role`, { role: selectedRoles[userId] });
      dispatch({ type: SA_ACTIONS.SET_USERS_MSG, payload: "OK Role updated successfully." });
      fetchAllUsers();
      fetchStats();
    } catch (err) {
      dispatch({
        type: SA_ACTIONS.SET_USERS_MSG,
        payload: "X " + (err.response?.data?.message || "Failed to update role."),
      });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_ROLE_CHANGING, payload: { [userId]: false } });
    }
  };

  // -- Approve / Reject ----------------------------------------
  const handleApprove = async (id) => {
    dispatch({ type: SA_ACTIONS.SET_ACTION_LOADING, payload: { [id]: "approve" } });
    try {
      await api.put(`/api/superadmin/users/${id}/approve`);
      dispatch({ type: SA_ACTIONS.SET_PENDING_MSG, payload: "OK User approved." });
      fetchPendingUsers();
      fetchStats();
    } catch (err) {
      dispatch({
        type: SA_ACTIONS.SET_PENDING_MSG,
        payload: "X " + (err.response?.data?.message || "Failed to approve user."),
      });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_ACTION_LOADING, payload: { [id]: null } });
    }
  };

  const handleReject = async (id) => {
    dispatch({ type: SA_ACTIONS.SET_ACTION_LOADING, payload: { [id]: "reject" } });
    try {
      await api.put(`/api/superadmin/users/${id}/reject`);
      dispatch({ type: SA_ACTIONS.SET_PENDING_MSG, payload: "OK User rejected." });
      fetchPendingUsers();
      fetchStats();
    } catch (err) {
      dispatch({
        type: SA_ACTIONS.SET_PENDING_MSG,
        payload: "X " + (err.response?.data?.message || "Failed to reject user."),
      });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_ACTION_LOADING, payload: { [id]: null } });
    }
  };

  // -- Change password -----------------------------------------
  const handleChangePassword = async (e) => {
    e.preventDefault();
    dispatch({ type: SA_ACTIONS.SET_PWD_LOADING, payload: true });
    dispatch({ type: SA_ACTIONS.SET_PWD_MSG, payload: "" });
    try {
      const res = await api.put("/api/superadmin/change-password", pwdForm);
      dispatch({ type: SA_ACTIONS.SET_PWD_MSG, payload: "OK " + res.data.message });
      dispatch({ type: SA_ACTIONS.SET_PWD_IS_ERROR, payload: false });
      dispatch({
        type: SA_ACTIONS.SET_PWD_FORM,
        payload: { currentPassword: "", newPassword: "", confirmPassword: "" },
      });
    } catch (err) {
      dispatch({
        type: SA_ACTIONS.SET_PWD_MSG,
        payload: "X " + (err.response?.data?.message || "Failed to change password."),
      });
      dispatch({ type: SA_ACTIONS.SET_PWD_IS_ERROR, payload: true });
    } finally {
      dispatch({ type: SA_ACTIONS.SET_PWD_LOADING, payload: false });
    }
  };

  const filteredUsers = allUsers.filter(
    (u) =>
      userSearch === "" ||
      u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.role.toLowerCase().includes(userSearch.toLowerCase())
  );

  const inputCls =
    "w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400 outline-none text-sm";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        onLogout={handleLogout}
        title="Super Admin Panel"
        user={saUser}
        onProfile={() => navigate("/profile", { state: { returnTo: "/super-admin" } })}
      />

      <div className="flex flex-1">
        {/* -- SIDEBAR ------------------------------------------- */}
        <aside
          className="hidden md:flex w-64 bg-gray-900 text-white flex-col flex-shrink-0 overflow-y-auto fixed left-0 top-0 z-40"
          style={{ height: "100vh" }}
        >
          <div className="p-5 border-b border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-700 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow">
                S
              </div>
              <div>
                <p className="font-bold text-sm text-white">Super Admin</p>
                <p className="text-gray-400 text-xs">Full System Control</p>
              </div>
            </div>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => setModule(item.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  activeModule === item.key
                    ? "bg-blue-700 text-white shadow"
                    : "text-gray-300 hover:bg-gray-800"
                }`}
              >
                <Icon d={item.icon} className="w-5 h-5 flex-shrink-0" />
                {item.label}
                {item.key === "pending" && stats.pendingUsers > 0 && (
                  <span className="ml-auto bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">
                    {stats.pendingUsers}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="p-4 border-t border-gray-700">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-300 hover:bg-gray-800 transition"
            >
              <Icon d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              Logout
            </button>
          </div>
        </aside>

        {/* -- MAIN CONTENT -------------------------------------- */}
        <main
          className="flex-1 overflow-y-auto bg-gray-100 md:ml-64"
          style={{ minHeight: "calc(100vh - 48px)" }}
        >
          <div className="bg-white shadow-sm px-8 py-4 flex items-center justify-between sticky top-0 z-10 border-b">
            <div>
              <h1 className="text-xl font-bold text-gray-800">{TITLES[activeModule]}</h1>
              <p className="text-xs text-gray-400">DRDO — RCI · Super Admin Panel</p>
            </div>
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span className="text-red-700 text-xs font-semibold">SuperAdmin Access</span>
            </div>
          </div>

          <div className="p-8">
            {/* ══ HOME ══════════════════════════════════════════ */}
            {activeModule === "home" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <StatCard
                    label="Total Admins"
                    value={stats.totalAdmins}
                    color="border-blue-500"
                    icon="👤"
                  />
                  <StatCard
                    label="Total Users"
                    value={stats.totalUsers}
                    color="border-green-500"
                    icon="👥"
                  />
                  <StatCard
                    label="Pending Approvals"
                    value={stats.pendingUsers}
                    color="border-yellow-500"
                    icon="⏳"
                  />
                </div>
                <div className="bg-white rounded-2xl shadow p-8">
                  <h2 className="text-lg font-bold text-gray-800 mb-3">Welcome, Super Admin</h2>
                  <p className="text-gray-500 text-sm leading-relaxed">
                    You have full control over the RCI portal. Use the sidebar to manage Admin
                    accounts, view all users, approve registrations, and configure roles.
                  </p>
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      onClick={() => setModule("create-admin")}
                      className="flex items-center gap-3 p-4 border-2 border-dashed border-blue-200 rounded-xl hover:bg-blue-50 transition text-blue-700 font-medium text-sm"
                    >
                      <Icon d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      Create a new Admin account
                    </button>
                    <button
                      onClick={() => setModule("pending")}
                      className="flex items-center gap-3 p-4 border-2 border-dashed border-yellow-200 rounded-xl hover:bg-yellow-50 transition text-yellow-700 font-medium text-sm"
                    >
                      <Icon d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      Review pending approvals{stats.pendingUsers > 0 && ` (${stats.pendingUsers})`}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ══ CREATE ADMIN ══════════════════════════════════ */}
            {activeModule === "create-admin" && (
              <div className="max-w-xl">
                <div className="bg-white rounded-2xl shadow p-8">
                  <p className="text-sm text-gray-500 mb-6">
                    Create an Admin account. The Admin will be auto-approved and can immediately log
                    in. Only you (SuperAdmin) can create Admin accounts.
                  </p>
                  {createMsg && (
                    <div
                      className={`mb-4 p-3 rounded-lg text-sm font-medium ${createIsError ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                    >
                      {createMsg}
                    </div>
                  )}
                  <form onSubmit={handleCreateAdmin} className="space-y-4">
                    {[
                      {
                        label: "Full Name (optional)",
                        field: "fullName",
                        placeholder: "e.g. Dr. Rajesh Kumar",
                        required: false,
                      },
                      {
                        label: "Username *",
                        field: "username",
                        placeholder: "e.g. admin_rci",
                        required: true,
                      },
                      {
                        label: "Email *",
                        field: "email",
                        placeholder: "admin@rci.drdo.in",
                        required: true,
                        type: "email",
                      },
                      {
                        label: "Mobile *",
                        field: "mobile",
                        placeholder: "10-digit mobile",
                        required: true,
                      },
                    ].map(({ label, field, placeholder, required, type }) => (
                      <div key={field}>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                          {label}
                        </label>
                        <input
                          type={type || "text"}
                          placeholder={placeholder}
                          required={required}
                          value={createForm[field]}
                          onChange={(e) =>
                            dispatch({
                              type: SA_ACTIONS.SET_CREATE_FORM,
                              payload: { [field]: e.target.value },
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    ))}
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Strong password"
                          required
                          value={createForm.password}
                          onChange={(e) =>
                            dispatch({
                              type: SA_ACTIONS.SET_CREATE_FORM,
                              payload: { password: e.target.value },
                            })
                          }
                          className={inputCls + " pr-16"}
                        />
                        <button
                          type="button"
                          onClick={() => dispatch({ type: SA_ACTIONS.TOGGLE_SHOW_PASSWORD })}
                          className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 text-xs font-medium"
                        >
                          {showPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        Min 8 chars · uppercase · lowercase · number · special char (@$!%*?&)
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={creating}
                      className="w-full bg-blue-900 text-white py-3 rounded-xl font-semibold hover:bg-blue-800 transition disabled:opacity-50 text-sm"
                    >
                      {creating ? "Creating Admin..." : "Create Admin Account"}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ══ MANAGE ADMINS ═════════════════════════════════ */}
            {activeModule === "admins" && (
              <div>
                {adminsMsg && (
                  <div
                    className={`mb-4 p-3 rounded-lg text-sm font-medium ${adminsMsg.startsWith("X") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                  >
                    {adminsMsg}
                  </div>
                )}
                {adminsLoading ? (
                  <div className="flex justify-center py-16 text-gray-400">Loading admins...</div>
                ) : admins.length === 0 ? (
                  <div className="bg-white rounded-2xl shadow p-12 text-center text-gray-400">
                    <p className="text-lg font-semibold mb-2">No admins found</p>
                    <p className="text-sm">Create an Admin account using "Create Admin".</p>
                    <button
                      onClick={() => setModule("create-admin")}
                      className="mt-4 bg-blue-900 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 transition"
                    >
                      Create Admin
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {admins.map((admin) => (
                      <div
                        key={admin._id}
                        className="bg-white rounded-2xl shadow p-6 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-lg">
                            {admin.username[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">
                              {admin.fullName || admin.username}
                            </p>
                            <p className="text-sm text-gray-500">
                              {admin.username} · {admin.email}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Mobile: {admin.mobile} · Joined:{" "}
                              {new Date(admin.createdAt).toLocaleDateString("en-IN")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 flex-wrap justify-end">
                          <RoleBadge role={admin.role} />
                          <StatusBadge status={admin.status} />
                          {deleteConfirm === admin._id ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-red-600 font-medium">
                                Confirm delete?
                              </span>
                              <button
                                onClick={() => handleDeleteAdmin(admin._id)}
                                className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-700"
                              >
                                Yes, Delete
                              </button>
                              <button
                                onClick={() =>
                                  dispatch({ type: SA_ACTIONS.SET_DELETE_CONFIRM, payload: null })
                                }
                                className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-gray-200"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() =>
                                dispatch({
                                  type: SA_ACTIONS.SET_DELETE_CONFIRM,
                                  payload: admin._id,
                                })
                              }
                              className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                            >
                              <Icon
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                className="w-3.5 h-3.5"
                              />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ══ ALL USERS ═════════════════════════════════════ */}
            {activeModule === "users" && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <input
                    type="text"
                    placeholder="Search by username, email or role..."
                    value={userSearch}
                    onChange={(e) =>
                      dispatch({ type: SA_ACTIONS.SET_USER_SEARCH, payload: e.target.value })
                    }
                    className="flex-1 p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400 outline-none text-sm"
                  />
                  <button
                    onClick={fetchAllUsers}
                    className="bg-blue-900 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-blue-800 transition"
                  >
                    Refresh
                  </button>
                </div>
                {usersMsg && (
                  <div
                    className={`mb-4 p-3 rounded-lg text-sm font-medium ${usersMsg.startsWith("X") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                  >
                    {usersMsg}
                  </div>
                )}
                {usersLoading ? (
                  <div className="flex justify-center py-16 text-gray-400">Loading users...</div>
                ) : (
                  <div className="bg-white rounded-2xl shadow overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b">
                            <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500">
                              User
                            </th>
                            <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500">
                              Email
                            </th>
                            <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500">
                              Current Role
                            </th>
                            <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500">
                              Status
                            </th>
                            <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500">
                              Change Role
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="text-center py-12 text-gray-400">
                                No users found.
                              </td>
                            </tr>
                          ) : (
                            filteredUsers.map((u) => (
                              <tr key={u._id} className="border-b hover:bg-gray-50 transition">
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-sm">
                                      {u.username[0].toUpperCase()}
                                    </div>
                                    <div>
                                      <p className="font-medium text-gray-800 text-sm">
                                        {u.username}
                                      </p>
                                      <p className="text-xs text-gray-400">{u.fullName || ""}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600">{u.email}</td>
                                <td className="px-6 py-4">
                                  <RoleBadge role={u.role} />
                                </td>
                                <td className="px-6 py-4">
                                  <StatusBadge status={u.status} />
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={selectedRoles[u._id] || u.role}
                                      onChange={(e) =>
                                        dispatch({
                                          type: SA_ACTIONS.UPDATE_SELECTED_ROLE,
                                          payload: { id: u._id, role: e.target.value },
                                        })
                                      }
                                      className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-400 outline-none"
                                    >
                                      {SUPERADMIN_ASSIGNABLE_ROLES.map((r) => (
                                        <option key={r} value={r}>
                                          {r}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      onClick={() => handleRoleChange(u._id)}
                                      disabled={roleChanging[u._id]}
                                      className="bg-blue-900 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-blue-800 transition disabled:opacity-50"
                                    >
                                      {roleChanging[u._id] ? "..." : "Apply"}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <div className="px-6 py-3 bg-gray-50 text-xs text-gray-400 border-t">
                      Showing {filteredUsers.length} of {allUsers.length} users
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ══ PENDING APPROVALS ═════════════════════════════ */}
            {activeModule === "pending" && (
              <div>
                {pendingMsg && (
                  <div
                    className={`mb-4 p-3 rounded-lg text-sm font-medium ${pendingMsg.startsWith("X") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                  >
                    {pendingMsg}
                  </div>
                )}
                {pendingLoading ? (
                  <div className="flex justify-center py-16 text-gray-400">
                    Loading pending users...
                  </div>
                ) : pendingUsers.length === 0 ? (
                  <div className="bg-white rounded-2xl shadow p-12 text-center">
                    <div className="text-5xl mb-4">OK</div>
                    <p className="text-gray-500 font-medium">No pending approvals</p>
                    <p className="text-gray-400 text-sm mt-1">
                      All registered users have been reviewed.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingUsers.map((u) => (
                      <div
                        key={u._id}
                        className="bg-white rounded-2xl shadow p-6 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-700 font-bold text-lg">
                            {u.username[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">
                              {u.fullName || u.username}
                            </p>
                            <p className="text-sm text-gray-500">
                              {u.username} · {u.email}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Mobile: {u.mobile} · Role: <strong>{u.role}</strong> · Registered:{" "}
                              {new Date(u.createdAt).toLocaleDateString("en-IN")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusBadge status={u.status} />
                          <button
                            onClick={() => handleApprove(u._id)}
                            disabled={!!actionLoading[u._id]}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-green-700 transition disabled:opacity-50"
                          >
                            {actionLoading[u._id] === "approve" ? "..." : "Approve"}
                          </button>
                          <button
                            onClick={() => handleReject(u._id)}
                            disabled={!!actionLoading[u._id]}
                            className="bg-red-50 text-red-600 px-4 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition disabled:opacity-50 border border-red-200"
                          >
                            {actionLoading[u._id] === "reject" ? "..." : "Reject"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ══ CHANGE PASSWORD ═══════════════════════════════ */}
            {activeModule === "password" && (
              <div className="max-w-md">
                <div className="bg-white rounded-2xl shadow p-8">
                  <p className="text-sm text-gray-500 mb-6">
                    Change your SuperAdmin password. Use a strong, unique password.
                  </p>
                  {pwdMsg && (
                    <div
                      className={`mb-4 p-3 rounded-lg text-sm font-medium ${pwdIsError ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                    >
                      {pwdMsg}
                    </div>
                  )}
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    {[
                      { label: "Current Password", field: "currentPassword", key: "current" },
                      { label: "New Password", field: "newPassword", key: "new" },
                      { label: "Confirm Password", field: "confirmPassword", key: "confirm" },
                    ].map(({ label, field, key }) => (
                      <div key={field}>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                          {label}
                        </label>
                        <div className="relative">
                          <input
                            type={showPwds[key] ? "text" : "password"}
                            required
                            value={pwdForm[field]}
                            onChange={(e) =>
                              dispatch({
                                type: SA_ACTIONS.SET_PWD_FORM,
                                payload: { [field]: e.target.value },
                              })
                            }
                            className={inputCls + " pr-16"}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              dispatch({ type: SA_ACTIONS.TOGGLE_SHOW_PWDS, payload: key })
                            }
                            className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 text-xs font-medium"
                          >
                            {showPwds[key] ? "Hide" : "Show"}
                          </button>
                        </div>
                      </div>
                    ))}
                    <p className="text-xs text-gray-400">
                      Min 8 chars · uppercase · lowercase · number · special char (@$!%*?&)
                    </p>
                    <button
                      type="submit"
                      disabled={pwdLoading}
                      className="w-full bg-blue-900 text-white py-3 rounded-xl font-semibold hover:bg-blue-800 transition disabled:opacity-50 text-sm"
                    >
                      {pwdLoading ? "Changing..." : "Change Password"}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default SuperAdminDashboard;
