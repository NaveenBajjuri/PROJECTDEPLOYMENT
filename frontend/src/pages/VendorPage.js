// ============================================================
// src/pages/VendorPage.js — VENDOR MODULE PAGE
// Similar interface as DC-DC module — list, search, create vendor
// Data persisted in localStorage so it survives navigation
// Field component defined OUTSIDE VendorPage to prevent remount bug
// ============================================================
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

const STORAGE_KEY = "vendorList";

// ── Defined OUTSIDE component so it is never recreated on re-render ──
const Field = ({ label, name, type, placeholder, value, onChange, error }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      {label} <span className="text-red-500">*</span>
    </label>
    <input
      type={type || "text"}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-900 outline-none transition
        ${error ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"}`}
    />
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
);

function VendorPage() {
  const navigate = useNavigate();

  // ── Load vendors from localStorage on mount ─────────────────
  const [vendors,       setVendors]       = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [search,        setSearch]        = useState("");
  const [user,          setUser]          = useState(null);
  const [sidebarOpen,   setSidebarOpen]   = useState(true);
  const [showForm,      setShowForm]      = useState(false);
  const [formData,      setFormData]      = useState({
    name: "", gstNo: "", location: "", mobileNo: "", email: ""
  });
  const [formErrors,    setFormErrors]    = useState({});
  const [createdVendor, setCreatedVendor] = useState(null);
  const [deleteId,      setDeleteId]      = useState(null);
  const [deleting,      setDeleting]      = useState(false);
  const [deleteMsg,     setDeleteMsg]     = useState("");


  const isAdmin = getRoleFromToken() === "Admin";

  // ── Persist vendors to localStorage whenever list changes ───
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vendors));
    } catch {
      // storage unavailable — silently ignore
    }
  }, [vendors]);

  useEffect(() => {
    import("../api/api").then(({ default: api }) => {
      api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
    });
  }, []);

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const handleModuleClick = (mod) => {
    if (mod === "vendor") return;
    if (mod === "ins")    { navigate("/ins"); return; }
    if (mod === "dcdc")   { navigate("/dcdc"); return; }
    if (mod === "imu")    { navigate("/imu"); return; }
    if (mod === "calibration") { navigate("/calibration"); return; }
    if (mod === "demands")     { navigate("/demands"); return; }
    if (mod === "approvals")   { navigate("/admin"); return; }
    if (mod === "users")       { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // ── FORM VALIDATION ────────────────────────────────────────
  const validate = () => {
    const errors = {};
    if (!formData.name.trim())     errors.name     = "Vendor name is required.";
    if (!formData.gstNo.trim())    errors.gstNo    = "GST No. is required.";
    if (!formData.location.trim()) errors.location = "Location is required.";
    if (!formData.mobileNo.trim()) errors.mobileNo = "Mobile No. is required.";
    else if (!/^\d{10}$/.test(formData.mobileNo.trim()))
      errors.mobileNo = "Mobile No. must be 10 digits.";
    if (!formData.email.trim())    errors.email    = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()))
      errors.email = "Enter a valid email address.";
    return errors;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleCreateVendor = () => {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    const newVendor = {
      id:        Date.now(),
      name:      formData.name.trim(),
      gstNo:     formData.gstNo.trim(),
      location:  formData.location.trim(),
      mobileNo:  formData.mobileNo.trim(),
      email:     formData.email.trim(),
      createdAt: new Date().toISOString(),
    };
    setVendors((prev) => [newVendor, ...prev]);
    setCreatedVendor(newVendor);
    setFormData({ name: "", gstNo: "", location: "", mobileNo: "", email: "" });
    setFormErrors({});
    setShowForm(false);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setFormData({ name: "", gstNo: "", location: "", mobileNo: "", email: "" });
    setFormErrors({});
  };

  // ── DELETE ─────────────────────────────────────────────────
  const confirmDelete = (id) => { setDeleteId(id); setDeleteMsg(""); };
  const cancelDelete  = ()   => { setDeleteId(null); setDeleteMsg(""); };

  const handleDelete = () => {
    if (!deleteId) return;
    setDeleting(true);
    setTimeout(() => {
      setVendors((prev) => prev.filter((v) => v.id !== deleteId));
      setDeleteMsg("✅ Vendor deleted successfully.");
      setTimeout(() => { setDeleteId(null); setDeleteMsg(""); }, 1500);
      setDeleting(false);
    }, 400);
  };

  // ── PDF (print vendor detail) ──────────────────────────────
  const handleDownloadPDF = (vendor) => {
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
      <title>${vendor.name} — Vendor Report</title>
      <style>body{font-family:Arial,sans-serif;margin:32px;color:#222}
      h1{color:#1e3a5f}table{border-collapse:collapse;width:100%;margin-top:16px}
      th,td{border:1px solid #ddd;padding:8px 12px;text-align:left}
      th{background:#1e3a5f;color:#fff}@media print{body{margin:16px}}</style>
      </head><body>
      <h1>Vendor Report: ${vendor.name}</h1>
      <table>
        <thead><tr><th>Field</th><th>Value</th></tr></thead>
        <tbody>
          <tr><td>Vendor Name</td><td>${vendor.name}</td></tr>
          <tr><td>GST No.</td><td>${vendor.gstNo}</td></tr>
          <tr><td>Location</td><td>${vendor.location}</td></tr>
          <tr><td>Mobile No.</td><td>${vendor.mobileNo}</td></tr>
          <tr><td>Email</td><td>${vendor.email}</td></tr>
          <tr><td>Created At</td><td>${new Date(vendor.createdAt).toLocaleString("en-IN")}</td></tr>
        </tbody>
      </table>
      </body></html>`;
    const win = window.open("", "_blank");
    if (!win) { alert("Popup blocked. Please allow popups for PDF download."); return; }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 600);
  };

  const filteredVendors = vendors.filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar
          activeModule="vendor"
          onModuleClick={handleModuleClick}
          isAdmin={isAdmin}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0">

          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900">Vendor Details</h2>
              <p className="text-gray-500 text-sm mt-1">Manage all vendor information</p>
            </div>
            <button
              onClick={() => { setShowForm(true); setCreatedVendor(null); }}
              className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-2 text-sm"
            >
              <span>+</span> Create New Vendor
            </button>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-1 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-indigo-700 text-xl">🏭</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Total Vendor Details</p>
                <p className="text-3xl font-bold text-blue-900">{vendors.length}</p>
              </div>
            </div>
          </div>

          {/* SEARCH */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="🔍 Search vendor by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border p-3 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
          </div>

          {/* CREATED VENDOR SUCCESS CARD */}
          {createdVendor && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-5 mb-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-green-800 font-bold text-base flex items-center gap-2">
                  <span>✅</span> Vendor Created Successfully
                </h3>
                <button
                  onClick={() => setCreatedVendor(null)}
                  className="text-gray-400 hover:text-gray-600 text-sm"
                >✕</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                {[
                  { label: "Vendor Name", value: createdVendor.name },
                  { label: "GST No.",     value: createdVendor.gstNo },
                  { label: "Location",    value: createdVendor.location },
                  { label: "Mobile No.",  value: createdVendor.mobileNo },
                  { label: "Email",       value: createdVendor.email },
                  { label: "Created At",  value: new Date(createdVendor.createdAt).toLocaleString("en-IN") },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-white rounded-lg px-4 py-2.5 border border-green-100">
                    <p className="text-gray-400 text-xs mb-0.5">{label}</p>
                    <p className="font-semibold text-gray-800 truncate">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TABLE */}
          <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
            {filteredVendors.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <p className="text-4xl mb-3">🏭</p>
                <p className="font-medium">No vendors found</p>
                <p className="text-sm mt-1">
                  {search ? "Try a different search" : "Create your first vendor using the button above"}
                </p>
              </div>
            ) : (
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-blue-900 text-white">
                  <tr>
                    <th className="px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Vendor Name</th>
                    <th className="px-4 py-3 text-left">GST No.</th>
                    <th className="px-4 py-3 text-left">Location</th>
                    <th className="px-4 py-3 text-left">Mobile No.</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-left">Created At</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVendors.map((vendor, index) => (
                    <tr key={vendor.id} className="border-b hover:bg-blue-50 transition">
                      <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3 font-semibold text-blue-800">{vendor.name}</td>
                      <td className="px-4 py-3 text-gray-600">{vendor.gstNo}</td>
                      <td className="px-4 py-3 text-gray-600">{vendor.location}</td>
                      <td className="px-4 py-3 text-gray-600">{vendor.mobileNo}</td>
                      <td className="px-4 py-3 text-gray-600">{vendor.email}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(vendor.createdAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => navigate(`/vendor/${vendor.id}`)}
                            className="bg-blue-900 text-white px-3 py-1.5 rounded-lg hover:bg-blue-800 transition text-xs font-semibold"
                          >
                            View →
                          </button>
                          <button
                            onClick={() => handleDownloadPDF(vendor)}
                            className="bg-orange-500 text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 transition text-xs font-semibold flex items-center gap-1"
                          >
                            📄 PDF
                          </button>
                          <button
                            onClick={() => confirmDelete(vendor.id)}
                            className="bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 transition text-xs font-semibold flex items-center gap-1"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* CREATE VENDOR MODAL */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-blue-900">Create New Vendor</h3>
                <p className="text-gray-400 text-sm mt-0.5">Fill in the vendor details below</p>
              </div>
              <button onClick={handleCancelForm} className="text-gray-400 hover:text-gray-600 text-2xl transition leading-none">✕</button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <Field label="Vendor Name" name="name"     placeholder="e.g. Tata Electronics Pvt. Ltd."
                value={formData.name}     onChange={handleInputChange} error={formErrors.name} />
              <Field label="GST No."     name="gstNo"    placeholder="e.g. 29ABCDE1234F1Z5"
                value={formData.gstNo}    onChange={handleInputChange} error={formErrors.gstNo} />
              <Field label="Location"    name="location" placeholder="e.g. Hyderabad, Telangana"
                value={formData.location} onChange={handleInputChange} error={formErrors.location} />
              <Field label="Mobile No."  name="mobileNo" type="tel" placeholder="e.g. 9876543210"
                value={formData.mobileNo} onChange={handleInputChange} error={formErrors.mobileNo} />
              <Field label="Email"       name="email"    type="email" placeholder="e.g. contact@vendor.com"
                value={formData.email}    onChange={handleInputChange} error={formErrors.email} />
            </div>
            <div className="flex gap-3 px-6 py-5 border-t border-gray-100">
              <button onClick={handleCancelForm}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm">
                Cancel
              </button>
              <button onClick={handleCreateVendor}
                className="flex-1 bg-blue-900 text-white px-5 py-2.5 rounded-lg hover:bg-blue-800 transition font-semibold text-sm flex items-center justify-center gap-2">
                <span>+</span> Create Vendor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">🗑️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete Vendor?</h3>
              <p className="text-gray-500 text-sm">This will permanently delete this vendor. This action cannot be undone.</p>
            </div>
            {deleteMsg && (
              <div className={`text-sm p-3 rounded-lg mb-4 text-center font-medium
                ${deleteMsg.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                {deleteMsg}
              </div>
            )}
            <div className="flex gap-3 justify-center">
              <button onClick={cancelDelete}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 bg-red-600 text-white px-5 py-2.5 rounded-lg hover:bg-red-700 transition font-semibold text-sm disabled:opacity-50">
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VendorPage;
