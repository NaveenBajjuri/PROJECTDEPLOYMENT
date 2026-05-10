// ============================================================
// src/pages/dashboard/AdminDashboard.js — ADMIN DASHBOARD
// REFACTORED: useReducer (adminReducer) replaces all useState
// All functionality preserved exactly
// ============================================================
import React, { useReducer, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { clearToken } from "../../utils/tokenUtils";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { profileService, userAdminService } from "../../services/profileService";
import { adminReducer, adminInitialState, ADMIN_ACTIONS } from "../../reducers/dashboardReducer";

const ROLES = ["Admin", "Technician", "Scientist", "Student", "Lab Manager", "Operator"];
const DEMAND_STORAGE_KEY = "demandsList";

function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [state, dispatch] = useReducer(adminReducer, adminInitialState(location.state));
  const {
    activeModule,
    user,
    pendingUsers,
    approvalsLoading,
    approvalsMsg,
    allUsers,
    usersLoading,
    usersMsg,
    userSearch,
    roleChanging,
    selectedRoles,
    demands,
    showDemandForm,
    demandForm,
    demandFormErrors,
    demandSuccessMsg,
    infoDemand,
  } = state;

  // Persist demands to localStorage
  useEffect(() => {
    localStorage.setItem(DEMAND_STORAGE_KEY, JSON.stringify(demands));
  }, [demands]);

  useEffect(() => {
    profileService
      .getMe()
      .then((res) => dispatch({ type: ADMIN_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
    window.history.replaceState({}, document.title);
  }, []);

  useEffect(() => {
    if (activeModule === "approvals") fetchPendingUsers();
    if (activeModule === "users") fetchAllUsers();
  }, [activeModule]); // eslint-disable-line react-hooks/exhaustive-deps

  // -- Approvals handlers ------------------------------------
  const fetchPendingUsers = async () => {
    dispatch({ type: ADMIN_ACTIONS.SET_APPROVALS_LOADING, payload: true });
    dispatch({ type: ADMIN_ACTIONS.SET_APPROVALS_MSG, payload: "" });
    try {
      const res = await userAdminService.getPending();
      dispatch({ type: ADMIN_ACTIONS.SET_PENDING_USERS, payload: res.data });
    } catch {
      dispatch({
        type: ADMIN_ACTIONS.SET_APPROVALS_MSG,
        payload: "X Failed to load pending users",
      });
    } finally {
      dispatch({ type: ADMIN_ACTIONS.SET_APPROVALS_LOADING, payload: false });
    }
  };

  const approveUser = async (id) => {
    try {
      await userAdminService.approve(id);
      fetchPendingUsers();
    } catch (err) {
      dispatch({
        type: ADMIN_ACTIONS.SET_APPROVALS_MSG,
        payload: err.response?.data?.message || "X Failed to approve user",
      });
    }
  };

  const rejectUser = async (id) => {
    try {
      await userAdminService.reject(id);
      fetchPendingUsers();
    } catch (err) {
      dispatch({
        type: ADMIN_ACTIONS.SET_APPROVALS_MSG,
        payload: err.response?.data?.message || "X Failed to reject user",
      });
    }
  };

  // -- Users handlers ----------------------------------------
  const fetchAllUsers = async () => {
    dispatch({ type: ADMIN_ACTIONS.SET_USERS_LOADING, payload: true });
    dispatch({ type: ADMIN_ACTIONS.SET_USERS_MSG, payload: "" });
    try {
      const res = await userAdminService.getAll();
      dispatch({ type: ADMIN_ACTIONS.SET_ALL_USERS, payload: res.data });
      const roles = {};
      res.data.forEach((u) => {
        roles[u._id] = u.role;
      });
      dispatch({ type: ADMIN_ACTIONS.SET_SELECTED_ROLES, payload: roles });
    } catch {
      dispatch({ type: ADMIN_ACTIONS.SET_USERS_MSG, payload: "X Failed to load users" });
    } finally {
      dispatch({ type: ADMIN_ACTIONS.SET_USERS_LOADING, payload: false });
    }
  };

  const changeRole = async (id) => {
    const newRole = selectedRoles[id];
    dispatch({ type: ADMIN_ACTIONS.SET_ROLE_CHANGING, payload: { [id]: true } });
    dispatch({ type: ADMIN_ACTIONS.SET_USERS_MSG, payload: "" });
    try {
      await userAdminService.changeRole(id, newRole);
      dispatch({ type: ADMIN_ACTIONS.SET_USERS_MSG, payload: "OK Role updated successfully" });
      await fetchAllUsers();
    } catch (err) {
      dispatch({
        type: ADMIN_ACTIONS.SET_USERS_MSG,
        payload: err.response?.data?.message || "X Failed to change role",
      });
    } finally {
      dispatch({ type: ADMIN_ACTIONS.SET_ROLE_CHANGING, payload: { [id]: false } });
    }
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    return u.username?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
  });

  // -- Demands handlers --------------------------------------
  const validateDemandForm = () => {
    const errors = {};
    if (!demandForm.items.trim()) errors.items = "Items required";
    if (!demandForm.vendor.trim()) errors.vendor = "Vendor required";
    if (!demandForm.who.trim()) errors.who = "Requested by required";
    if (!demandForm.date.trim()) errors.date = "Date required";
    return errors;
  };

  const handleDemandSubmit = () => {
    const errors = validateDemandForm();
    if (Object.keys(errors).length > 0) {
      dispatch({ type: ADMIN_ACTIONS.SET_DEMAND_FORM_ERRORS, payload: errors });
      return;
    }
    const newDemand = {
      id: Date.now().toString(),
      label: `Demand${demands.length + 1}`,
      ...demandForm,
      status: "procurement",
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: ADMIN_ACTIONS.ADD_DEMAND, payload: newDemand });
    setTimeout(() => dispatch({ type: ADMIN_ACTIONS.SET_DEMAND_SUCCESS, payload: "" }), 3000);
  };

  const completeDemand = (id) =>
    dispatch({ type: ADMIN_ACTIONS.MARK_DEMAND_COMPLETED, payload: id });
  const deleteDemand = (id) => dispatch({ type: ADMIN_ACTIONS.DELETE_DEMAND, payload: id });

  // -- Navigation --------------------------------------------
  const handleLogout = () => {
    clearToken();
    navigate("/");
  };

  const handleModuleClick = (module) => {
    if (module === "ins") {
      navigate("/ins");
      return;
    }
    if (module === "dcdc") {
      navigate("/dcdc");
      return;
    }
    if (module === "imu") {
      navigate("/imu");
      return;
    }
    if (module === "calibration") {
      navigate("/calibration");
      return;
    }
    if (module === "vendor") {
      navigate("/vendor");
      return;
    }
    if (module === "users") {
      dispatch({ type: ADMIN_ACTIONS.SET_USERS_LOADING, payload: false });
      dispatch({ type: ADMIN_ACTIONS.SET_ALL_USERS, payload: [] });
      dispatch({ type: ADMIN_ACTIONS.SET_USER_SEARCH, payload: "" });
      dispatch({ type: ADMIN_ACTIONS.SET_USERS_MSG, payload: "" });
    }
    if (module === "approvals") {
      dispatch({ type: ADMIN_ACTIONS.SET_APPROVALS_LOADING, payload: false });
      dispatch({ type: ADMIN_ACTIONS.SET_PENDING_USERS, payload: [] });
      dispatch({ type: ADMIN_ACTIONS.SET_APPROVALS_MSG, payload: "" });
    }
    dispatch({ type: ADMIN_ACTIONS.SET_ACTIVE_MODULE, payload: module });
  };

  // -- Helpers -----------------------------------------------
  const statusBadge = (status) => {
    const map = {
      approved: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800",
      rejected: "bg-red-100 text-red-800",
    };
    return (
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-600"}`}
      >
        {status}
      </span>
    );
  };

  const DemandCard = ({ demand, showCompleteBtn }) => (
    <div className="bg-white p-4 rounded-xl shadow hover:shadow-md transition border border-gray-100">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-semibold text-gray-800 text-sm truncate max-w-xs">{demand.items}</h4>
        <span
          className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
            demand.status === "completed"
              ? "bg-green-100 text-green-700"
              : "bg-yellow-100 text-yellow-700"
          }`}
        >
          {demand.status === "completed" ? "Completed" : "In Procurement"}
        </span>
      </div>
      <div className="text-xs text-gray-500 space-y-1 mb-3">
        <p>
          <span className="font-medium text-gray-600">Vendor:</span> {demand.vendor}
        </p>
        <p>
          <span className="font-medium text-gray-600">Requested by:</span> {demand.who}
        </p>
        <p>
          <span className="font-medium text-gray-600">Date:</span> {demand.date}
        </p>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => dispatch({ type: ADMIN_ACTIONS.SET_INFO_DEMAND, payload: demand })}
          className="text-xs px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition font-medium"
        >
          ℹ️ Info
        </button>
        {showCompleteBtn && (
          <button
            onClick={() => completeDemand(demand.id)}
            className="text-xs px-3 py-1.5 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition font-medium"
          >
            OK Complete
          </button>
        )}
        <button
          onClick={() => deleteDemand(demand.id)}
          className="text-xs px-3 py-1.5 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition font-medium ml-auto"
        >
          🗑️ Delete
        </button>
      </div>
    </div>
  );

  const procurementDemands = demands.filter((d) => d.status === "procurement");
  const completedDemands = demands.filter((d) => d.status === "completed");

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} title="RCI Admin Portal" user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule={activeModule} onModuleClick={handleModuleClick} isAdmin={true} />

        <div
          className="min-w-0 flex-1 bg-gray-100 p-4 md:p-8 overflow-y-auto md:ml-64"
          style={{ minHeight: "calc(100vh - 48px)" }}
        >
          {/* -- HOME ---------------------------------------- */}
          {activeModule === "home" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white shadow-2xl rounded-2xl px-6 py-10 sm:px-16 sm:py-14 text-center max-w-3xl w-full">
                <div className="w-16 h-16 bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-white text-2xl font-black">RCI</span>
                </div>
                <h2 className="text-4xl font-bold text-blue-900 mb-3">Welcome, Admin</h2>
                <p className="text-gray-500">Manage users and INS data from the sidebar</p>
              </div>
            </div>
          )}

          {/* -- APPROVALS ----------------------------------- */}
          {activeModule === "approvals" && (
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-900 mb-6">Pending Approvals</h2>
              {approvalsMsg && (
                <p
                  className={`mb-4 text-sm font-medium ${approvalsMsg.startsWith("X") ? "text-red-500" : "text-gray-600"}`}
                >
                  {approvalsMsg}
                </p>
              )}
              {approvalsLoading ? (
                <p className="text-gray-500">Loading...</p>
              ) : pendingUsers.length === 0 ? (
                <div className="bg-white p-8 rounded-xl shadow text-center">
                  <p className="text-4xl mb-3">OK</p>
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
                          <span className="font-semibold text-gray-600">Email:</span> {u.email}
                        </p>
                        <p>
                          <span className="font-semibold text-gray-600">Mobile:</span> {u.mobile}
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

          {/* -- USERS --------------------------------------- */}
          {activeModule === "users" && (
            <div className="max-w-5xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-900 mb-6">User Management</h2>
              <div className="mb-5 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="Search by username or email..."
                  value={userSearch}
                  onChange={(e) =>
                    dispatch({ type: ADMIN_ACTIONS.SET_USER_SEARCH, payload: e.target.value })
                  }
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                />
              </div>
              {usersMsg && (
                <p
                  className={`mb-4 text-sm font-medium ${usersMsg.startsWith("X") ? "text-red-500" : "text-green-600"}`}
                >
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
                                  dispatch({
                                    type: ADMIN_ACTIONS.UPDATE_SELECTED_ROLE,
                                    payload: { id: u._id, role: e.target.value },
                                  })
                                }
                                className="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                              >
                                {ROLES.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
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

          {/* -- DEMANDS ------------------------------------- */}
          {activeModule === "demands" && (
            <div className="max-w-5xl mx-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-blue-900 flex items-center gap-2">
                  📋 Demands
                </h2>
                <button
                  onClick={() => {
                    dispatch({ type: ADMIN_ACTIONS.SHOW_DEMAND_FORM });
                  }}
                  className="bg-blue-900 text-white px-5 py-2 rounded-xl hover:bg-blue-800 transition text-sm font-semibold shadow"
                >
                  + Create New Demand
                </button>
              </div>

              {demandSuccessMsg && (
                <p className="mb-4 text-sm text-green-600 font-medium">{demandSuccessMsg}</p>
              )}

              {showDemandForm && (
                <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
                    <h3 className="text-lg font-bold text-blue-900 mb-4">New Demand</h3>
                    <div className="space-y-3">
                      {[
                        { key: "items", label: "Items", placeholder: "List items to procure..." },
                        { key: "vendor", label: "Vendor", placeholder: "Vendor name..." },
                        { key: "who", label: "Requested By", placeholder: "Your name..." },
                        { key: "date", label: "Date Required", placeholder: "", type: "date" },
                      ].map(({ key, label, placeholder, type }) => (
                        <div key={key}>
                          <label className="block text-xs font-semibold text-gray-600 mb-1">
                            {label}
                          </label>
                          {key === "items" ? (
                            <textarea
                              value={demandForm[key]}
                              onChange={(e) =>
                                dispatch({
                                  type: ADMIN_ACTIONS.SET_DEMAND_FORM_FIELD,
                                  payload: { name: key, value: e.target.value },
                                })
                              }
                              placeholder={placeholder}
                              rows={3}
                              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 ${demandFormErrors[key] ? "border-red-400" : "border-gray-300"}`}
                            />
                          ) : (
                            <input
                              type={type || "text"}
                              value={demandForm[key]}
                              onChange={(e) =>
                                dispatch({
                                  type: ADMIN_ACTIONS.SET_DEMAND_FORM_FIELD,
                                  payload: { name: key, value: e.target.value },
                                })
                              }
                              placeholder={placeholder}
                              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 ${demandFormErrors[key] ? "border-red-400" : "border-gray-300"}`}
                            />
                          )}
                          {demandFormErrors[key] && (
                            <p className="text-xs text-red-500 mt-0.5">{demandFormErrors[key]}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-3 mt-5">
                      <button
                        onClick={handleDemandSubmit}
                        className="flex-1 bg-blue-900 text-white py-2.5 rounded-xl hover:bg-blue-800 transition text-sm font-semibold"
                      >
                        Submit Demand
                      </button>
                      <button
                        onClick={() => dispatch({ type: ADMIN_ACTIONS.HIDE_DEMAND_FORM })}
                        className="flex-1 border border-gray-300 text-gray-600 py-2.5 rounded-xl hover:bg-gray-50 transition text-sm font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {infoDemand && (
                <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
                    <h3 className="text-lg font-bold text-blue-900 mb-4">Demand Info</h3>
                    <div className="space-y-2 text-sm">
                      <p>
                        <span className="font-semibold text-gray-600">Items:</span>{" "}
                        {infoDemand.items}
                      </p>
                      <p>
                        <span className="font-semibold text-gray-600">Vendor:</span>{" "}
                        {infoDemand.vendor}
                      </p>
                      <p>
                        <span className="font-semibold text-gray-600">Requested By:</span>{" "}
                        {infoDemand.who}
                      </p>
                      <p>
                        <span className="font-semibold text-gray-600">Date Required:</span>{" "}
                        {infoDemand.date}
                      </p>
                      <p>
                        <span className="font-semibold text-gray-600">Status:</span>{" "}
                        {infoDemand.status}
                      </p>
                      <p>
                        <span className="font-semibold text-gray-600">Created:</span>{" "}
                        {new Date(infoDemand.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        dispatch({ type: ADMIN_ACTIONS.SET_INFO_DEMAND, payload: null })
                      }
                      className="mt-5 w-full bg-blue-900 text-white py-2.5 rounded-xl hover:bg-blue-800 transition text-sm font-semibold"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}

              {demands.length === 0 ? (
                <div className="bg-white p-12 rounded-2xl shadow text-center">
                  <div className="text-5xl mb-3">📋</div>
                  <h3 className="text-lg font-bold text-gray-700 mb-1">No Demands Yet</h3>
                  <p className="text-gray-500 text-sm">Click "Create New Demand" to get started.</p>
                </div>
              ) : (
                <div className="space-y-8">
                  {procurementDemands.length > 0 && (
                    <div>
                      <h3 className="text-base font-bold text-gray-700 mb-3 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block"></span>
                        In Procurement ({procurementDemands.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {procurementDemands.map((d) => (
                          <DemandCard key={d.id} demand={d} showCompleteBtn={true} />
                        ))}
                      </div>
                    </div>
                  )}
                  {completedDemands.length > 0 && (
                    <div>
                      <h3 className="text-base font-bold text-gray-700 mb-3 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
                        Completed ({completedDemands.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {completedDemands.map((d) => (
                          <DemandCard key={d.id} demand={d} showCompleteBtn={false} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* -- FALLBACK ------------------------------------ */}
          {activeModule !== "home" &&
            activeModule !== "approvals" &&
            activeModule !== "users" &&
            activeModule !== "demands" && (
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
