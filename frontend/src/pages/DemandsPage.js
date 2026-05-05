// ============================================================
// src/pages/DemandsPage.js — DEMANDS MODULE PAGE
// Features: Create new demand, list demands in procurement stage,
//           move demand to completed stage, info modal, delete demand
// Data persisted in localStorage so it survives navigation
// ============================================================
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

const STORAGE_KEY = "demandsList";

function DemandsPage() {
  const navigate = useNavigate();
  const isAdmin = getRoleFromToken() === "Admin";

  const [demands, setDemands] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [user,        setUser]       = useState(null);
  const [sidebarOpen, setSidebarOpen]= useState(true);
  const [showForm,    setShowForm]   = useState(false);
  const [infoDemand,  setInfoDemand] = useState(null);
  const [formData,    setFormData]   = useState({ items: "", vendor: "", who: "", date: "" });
  const [formErrors,  setFormErrors] = useState({});
  const [successMsg,  setSuccessMsg] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demands));
  }, [demands]);

  useEffect(() => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const payload = JSON.parse(atob(token.split(".")[1]));
        setUser({ name: payload.name || payload.username || "User" });
      }
    } catch {}
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleModuleClick = (module) => {
    if (module === "ins")              navigate("/ins");
    else if (module === "dcdc")        navigate("/dcdc");
    else if (module === "imu")         navigate("/imu");
    else if (module === "calibration") navigate("/calibration");
    else if (module === "vendor")      navigate("/vendor");
    else if (module === "demands")     navigate("/demands");
    else                               navigate("/dashboard");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errors = {};
    if (!formData.items.trim())  errors.items  = "Items is required";
    if (!formData.vendor.trim()) errors.vendor = "Vendor name is required";
    if (!formData.who.trim())    errors.who    = "Who field is required";
    if (!formData.date.trim())   errors.date   = "Date is required";
    return errors;
  };

  const handleSubmit = () => {
    const errors = validate();
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    const newDemand = {
      id: Date.now(),
      label: `Demand${demands.length + 1}`,
      ...formData,
      status: "procurement",
      createdAt: new Date().toLocaleDateString("en-IN"),
    };
    setDemands((prev) => [...prev, newDemand]);
    setFormData({ items: "", vendor: "", who: "", date: "" });
    setFormErrors({});
    setShowForm(false);
    setSuccessMsg(`${newDemand.label} created successfully!`);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleMarkCompleted = (id, e) => {
    e.stopPropagation();
    setDemands((prev) => prev.map((d) => (d.id === id ? { ...d, status: "completed" } : d)));
  };

  const handleDelete = (id, e) => {
    e.stopPropagation();
    setDemands((prev) => prev.filter((d) => d.id !== id));
    if (infoDemand?.id === id) setInfoDemand(null);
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
          onClick={(e) => { e.stopPropagation(); setInfoDemand(demand); }}
          className="bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap"
        >
          ℹ Info
        </button>
        {showCompleteBtn ? (
          <button
            onClick={(e) => handleMarkCompleted(demand.id, e)}
            className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap"
          >
            ✅ Completed
          </button>
        ) : (
          <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap">
            ✅ Done
          </span>
        )}
        <button
          onClick={(e) => handleDelete(demand.id, e)}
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
        <Sidebar
          activeModule="demands"
          onModuleClick={handleModuleClick}
          isAdmin={isAdmin}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-y-auto">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-blue-900">📋 Demands</h1>
            <button
              onClick={() => setShowForm((prev) => !prev)}
              className="bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow transition"
            >
              + Create New Demand
            </button>
          </div>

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
                  onClick={() => { setShowForm(false); setFormErrors({}); }}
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
                  onClick={() => { setShowForm(false); setFormErrors({}); }}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition"
                >Cancel</button>
                <button
                  onClick={handleSubmit}
                  className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition shadow"
                >Submit</button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {demands.length === 0 && !showForm && (
            <div className="flex items-center justify-center h-64">
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
                <div className="text-5xl mb-4">📋</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">No Demands Yet</h3>
                <p className="text-gray-500 text-sm">Click "Create New Demand" to get started.</p>
              </div>
            </div>
          )}

          {/* List of Demands - side by side */}
          {demands.length > 0 && (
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
                        <DemandCard key={demand.id} demand={demand} showCompleteBtn={true} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Completed Stage */}
                <div>
                  <h3 className="text-sm font-bold text-green-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <span>✅</span> Completed Stage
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
                        <DemandCard key={demand.id} demand={demand} showCompleteBtn={false} />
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
          onClick={() => setInfoDemand(null)}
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
                  {infoDemand.status === "completed" ? "✅ Completed" : "🔄 Procurement"}
                </span>
              </div>
              <button
                onClick={() => setInfoDemand(null)}
                className="text-gray-400 hover:text-gray-700 text-2xl font-bold leading-none"
              >✕</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "Items",      value: infoDemand.items },
                { label: "Vendor",     value: infoDemand.vendor },
                { label: "Who",        value: infoDemand.who },
                { label: "Date",       value: infoDemand.date },
                { label: "Created At", value: infoDemand.createdAt },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl px-4 py-3">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
                  <p className="text-sm font-semibold text-gray-800">{value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => setInfoDemand(null)}
              className="mt-6 w-full bg-blue-900 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl transition"
            >Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DemandsPage;
