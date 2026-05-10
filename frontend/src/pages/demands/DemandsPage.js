// ============================================================
// src/pages/DemandsPage.js — DEMANDS MODULE PAGE
// Features: Create new demand, list demands in procurement stage,
//           move demand to completed stage, info modal, delete demand
// Data persisted in MongoDB via API
// FIXED: Uses profileService.getMe() for proper Navbar avatar
// ============================================================
import React, { useReducer, useEffect } from "react";
import { demandsReducer, demandsInitialState, DEMANDS_ACTIONS } from "../../reducers/demandsReducer";
import { useNavigate } from "react-router-dom";
import Navbar  from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { profileService } from "../../services/profileService";
import { demandService } from "../../services/demandsService";
import { clearToken, getRoleFromToken } from "../../utils/tokenUtils";

function DemandsPage() {
  const navigate = useNavigate();
  const isAdmin = getRoleFromToken() === "Admin";

  const [state, dispatch] = useReducer(demandsReducer, demandsInitialState);
  const { demands, user, showForm, infoDemand, formData, formErrors, successMsg, loading, submitting, apiError } = state;

  useEffect(() => {
    profileService.getMe().then((res) => dispatch({ type: DEMANDS_ACTIONS.SET_USER, payload: res.data })).catch(() => {});
    fetchDemands();
  }, []);

  const fetchDemands = () => {
    dispatch({ type: DEMANDS_ACTIONS.FETCH_START });
    demandService.getAll()
      .then((res) => dispatch({ type: DEMANDS_ACTIONS.FETCH_SUCCESS, payload: res.data }))
      .catch(() => dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: "Failed to load demands."}))
      .finally(() => dispatch({ type: DEMANDS_ACTIONS.FETCH_ERROR, payload: '' }));
  };

  const handleLogout = () => {
    clearToken();
    navigate("/");
  };

  const handleModuleClick = (module) => {
    if (module === "ins")              navigate("/ins");
    else if (module === "dcdc")        navigate("/dcdc");
    else if (module === "imu")         navigate("/imu");
    else if (module === "calibration") navigate("/calibration");
    else if (module === "vendor")      navigate("/vendor");
    else if (module === "demands")     navigate("/demands");
    else if (module === "approvals")   navigate("/admin", { state: { module: "approvals" } });
    else if (module === "users")       navigate("/admin", { state: { module: "users" } });
    else                               navigate("/dashboard");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    dispatch({ type: DEMANDS_ACTIONS.SET_FORM_FIELD, payload: { name, value } });
    dispatch({ type: DEMANDS_ACTIONS.SET_FORM_ERRORS, payload: { ...formErrors, [name]: "" } });
  };

  const validate = () => {
    const errors = {};
    if (!formData.items.trim())  errors.items  = "Items is required";
    if (!formData.vendor.trim()) errors.vendor = "Vendor name is required";
    if (!formData.who.trim())    errors.who    = "Who field is required";
    if (!formData.date.trim())   errors.date   = "Date is required";
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validate();
    if (Object.keys(errors).length > 0) { dispatch({ type: DEMANDS_ACTIONS.SET_FORM_ERRORS, payload: errors }); return; }
    dispatch({ type: DEMANDS_ACTIONS.SET_SUBMITTING, payload: true });
    dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: "" });
    try {
      const res = await demandService.create(formData);
      const newDemand = res.data;
      dispatch({ type: DEMANDS_ACTIONS.SET_DEMANDS_LIST, payload: [...demands, newDemand] });
      ;
      dispatch({ type: DEMANDS_ACTIONS.SET_FORM_ERRORS, payload: {} });
      dispatch({ type: DEMANDS_ACTIONS.HIDE_FORM });
      dispatch({ type: DEMANDS_ACTIONS.SET_SUCCESS_MSG, payload: `${newDemand.label} created successfully!` });
      setTimeout(() => dispatch({ type: DEMANDS_ACTIONS.SET_SUCCESS_MSG, payload: "" }), 3000);
    } catch (err) {
      dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: err.response?.data?.message || "Failed to create demand." });
    } finally {
      dispatch({ type: DEMANDS_ACTIONS.SET_SUBMITTING, payload: false });
    }
  };

  const handleMarkCompleted = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await demandService.markCompleted(id);
      dispatch({ type: DEMANDS_ACTIONS.SET_DEMANDS_LIST, payload: demands.map((d) => (d._id === id ? res.data.demand : d)) });
    } catch {
      dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: "Failed to update demand status." });
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await demandService.deleteById(id);
      dispatch({ type: DEMANDS_ACTIONS.SET_DEMANDS_LIST, payload: demands.filter((d) => d._id !== id) });
      if (infoDemand?._id === id) dispatch({ type: DEMANDS_ACTIONS.HIDE_INFO });
    } catch {
      dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: "Failed to delete demand." });
    }
  };

  const procurementDemands = demands.filter((d) => d.status === "procurement");
  const completedDemands   = demands.filter((d) => d.status === "completed");

  const DemandCard = ({ demand, showCompleteBtn }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 px-4 py-3 flex items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-blue-900 text-sm truncate">{demand.label}</p>
        <p className="text-xs text-gray-400 mt-0.5 truncate">
          {demand.items} &bull; {demand.vendor} &bull; {demand.date}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={(e) => { e.stopPropagation(); dispatch({ type: DEMANDS_ACTIONS.SHOW_INFO, payload: demand }); }}
          className="bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap"
        >
          ℹ Info
        </button>
        {showCompleteBtn ? (
          <button
            onClick={(e) => handleMarkCompleted(demand._id, e)}
            className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap"
          >
            OK Completed
          </button>
        ) : (
          <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap">
            OK Done
          </span>
        )}
        <button
          onClick={(e) => handleDelete(demand._id, e)}
          className="bg-red-100 hover:bg-red-200 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap"
        >
          🗑 Delete
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="demands" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-y-auto md:ml-64">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-blue-900">📋 Demands</h1>
            <button
              onClick={() => dispatch({ type: DEMANDS_ACTIONS.SHOW_FORM })}
              className="bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow transition"
            >
              + Create New Demand
            </button>
          </div>

          {/* API error */}
          {apiError && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-medium">
              {apiError}
            </div>
          )}

          {/* Success message */}
          {successMsg && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 text-sm font-medium">
              {successMsg}
            </div>
          )}

          {/* Create Form */}
          {showForm && (
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-blue-900">Create New Demand</h2>
                <button
                  onClick={() => { dispatch({ type: DEMANDS_ACTIONS.HIDE_FORM }); dispatch({ type: DEMANDS_ACTIONS.SET_FORM_ERRORS, payload: {} }); dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: "" }); }}
                  className="text-gray-400 hover:text-gray-700 text-xl font-bold"
                >✕</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">

                {/* Items - full width */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Items <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="items" value={formData.items} onChange={handleChange}
                    placeholder="Enter items (e.g. IMU, DCDC, Cable Harness)"
                    className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-900 outline-none transition
                      ${formErrors.items ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"}`}
                  />
                  {formErrors.items && <p className="text-red-500 text-xs mt-1">{formErrors.items}</p>}
                </div>

                {/* Vendor Name */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Vendor Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="vendor" value={formData.vendor} onChange={handleChange}
                    placeholder="Enter vendor name"
                    className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-900 outline-none transition
                      ${formErrors.vendor ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"}`}
                  />
                  {formErrors.vendor && <p className="text-red-500 text-xs mt-1">{formErrors.vendor}</p>}
                </div>

                {/* Who */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Who <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="who" value={formData.who} onChange={handleChange}
                    placeholder="Enter responsible person"
                    className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-900 outline-none transition
                      ${formErrors.who ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"}`}
                  />
                  {formErrors.who && <p className="text-red-500 text-xs mt-1">{formErrors.who}</p>}
                </div>

                {/* Date */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date" name="date" value={formData.date} onChange={handleChange}
                    className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-900 outline-none transition
                      ${formErrors.date ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"}`}
                  />
                  {formErrors.date && <p className="text-red-500 text-xs mt-1">{formErrors.date}</p>}
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => { dispatch({ type: DEMANDS_ACTIONS.HIDE_FORM }); dispatch({ type: DEMANDS_ACTIONS.SET_FORM_ERRORS, payload: {} }); dispatch({ type: DEMANDS_ACTIONS.SET_API_ERROR, payload: "" }); }}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition"
                >Cancel</button>
                <button
                  onClick={handleSubmit} disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition shadow disabled:opacity-60"
                >{submitting ? "Submitting..." : "Submit"}</button>
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center h-64">
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
                <div className="text-5xl mb-4">⏳</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">Loading Demands...</h3>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!loading && demands.length === 0 && !showForm && (
            <div className="flex items-center justify-center h-64">
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
                <div className="text-5xl mb-4">📋</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">No Demands Yet</h3>
                <p className="text-gray-500 text-sm">Click "Create New Demand" to get started.</p>
              </div>
            </div>
          )}

          {/* List of Demands - side by side */}
          {!loading && demands.length > 0 && (
            <>
              <h2 className="text-xl font-bold text-gray-800 mb-5">List of Demands</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Procurement Stage */}
                <div>
                  <h3 className="text-sm font-bold text-yellow-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <span>🔄</span> Procurement Stage
                    <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                      {procurementDemands.length}
                    </span>
                  </h3>
                  {procurementDemands.length === 0 ? (
                    <div className="bg-white rounded-xl border border-dashed border-yellow-200 px-5 py-8 text-center text-sm text-gray-400">
                      No demands in procurement
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {procurementDemands.map((demand) => (
                        <DemandCard key={demand._id} demand={demand} showCompleteBtn={true} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Completed Stage */}
                <div>
                  <h3 className="text-sm font-bold text-green-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <span>OK</span> Completed Stage
                    <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                      {completedDemands.length}
                    </span>
                  </h3>
                  {completedDemands.length === 0 ? (
                    <div className="bg-white rounded-xl border border-dashed border-green-200 px-5 py-8 text-center text-sm text-gray-400">
                      No demands completed yet
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {completedDemands.map((demand) => (
                        <DemandCard key={demand._id} demand={demand} showCompleteBtn={false} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Info Modal */}
      {infoDemand && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => dispatch({ type: DEMANDS_ACTIONS.HIDE_INFO })}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-blue-900">{infoDemand.label}</h2>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold
                  ${infoDemand.status === "completed"
                    ? "bg-green-100 text-green-700"
                    : "bg-yellow-100 text-yellow-700"}`}>
                  {infoDemand.status === "completed" ? "OK Completed" : "🔄 Procurement"}
                </span>
              </div>
              <button
                onClick={() => dispatch({ type: DEMANDS_ACTIONS.HIDE_INFO })}
                className="text-gray-400 hover:text-gray-700 text-2xl font-bold leading-none"
              >✕</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "Items",      value: infoDemand.items },
                { label: "Vendor",     value: infoDemand.vendor },
                { label: "Who",        value: infoDemand.who },
                { label: "Date",       value: infoDemand.date },
                { label: "Created At", value: new Date(infoDemand.createdAt).toLocaleDateString("en-IN") },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl px-4 py-3">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
                  <p className="text-sm font-semibold text-gray-800">{value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => dispatch({ type: DEMANDS_ACTIONS.HIDE_INFO })}
              className="mt-6 w-full bg-blue-900 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl transition"
            >Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DemandsPage;
