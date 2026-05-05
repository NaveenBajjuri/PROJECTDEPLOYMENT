// ============================================================
// src/pages/VendorDetail.js — VENDOR DETAIL PAGE
// Mirrors DCDCDetail layout:
//   - Info cards for each vendor field
//   - Header with back button, PDF and Delete actions
//   - Delete confirmation modal
//   - Download PDF
// Data is read from localStorage (same as VendorPage)
// ============================================================

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api     from "../api/api";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

const STORAGE_KEY = "vendorList";

function VendorDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [vendor,          setVendor]          = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [user,            setUser]            = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting,        setDeleting]        = useState(false);
  const [msg,             setMsg]             = useState("");
  const [sidebarOpen,     setSidebarOpen]     = useState(true);

  const isAdmin = getRoleFromToken() === "Admin";

  // ── Load vendor from localStorage by id ─────────────────
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const list  = saved ? JSON.parse(saved) : [];
      const found = list.find((v) => String(v.id) === String(id));
      setVendor(found || null);
    } catch {
      setVendor(null);
    } finally {
      setLoading(false);
    }

    import("../api/api").then(({ default: apiMod }) => {
      apiMod.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
    });
  }, [id]);

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const handleModuleClick = (mod) => {
    if (mod === "vendor") { navigate("/vendor"); return; }
    if (mod === "ins")    { navigate("/ins"); return; }
    if (mod === "dcdc")   { navigate("/dcdc"); return; }
    if (mod === "imu")    { navigate("/imu"); return; }
    if (mod === "calibration") { navigate("/calibration"); return; }
    if (mod === "approvals")   { navigate("/admin"); return; }
    if (mod === "users")       { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // ── DELETE ────────────────────────────────────────────────
  const handleDeleteVendor = () => {
    setDeleting(true);
    setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const list  = saved ? JSON.parse(saved) : [];
        const updated = list.filter((v) => String(v.id) !== String(id));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      navigate("/vendor");
    }, 400);
  };

  // ── DOWNLOAD PDF ──────────────────────────────────────────
  const handleDownloadPDF = () => {
    if (!vendor) return;
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
      <title>${vendor.name} — Vendor Report</title>
      <style>
        body{font-family:Arial,sans-serif;margin:32px;color:#222}
        h1{color:#1e3a5f}
        .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;font-size:13px}
        .info-card{border:1px solid #e5e7eb;border-radius:8px;padding:10px 14px;background:#f9fafb}
        .info-label{font-size:11px;color:#9ca3af;font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px}
        .info-value{font-size:14px;font-weight:700;color:#111}
        @media print{body{margin:16px}}
      </style>
      </head><body>
      <h1>Vendor Report: ${vendor.name}</h1>
      <hr style="border-color:#1e3a5f;margin-bottom:20px"/>
      <div class="info-grid">
        <div class="info-card"><div class="info-label">Vendor Name</div><div class="info-value">${vendor.name}</div></div>
        <div class="info-card"><div class="info-label">GST No.</div><div class="info-value">${vendor.gstNo}</div></div>
        <div class="info-card"><div class="info-label">Location</div><div class="info-value">${vendor.location}</div></div>
        <div class="info-card"><div class="info-label">Mobile No.</div><div class="info-value">${vendor.mobileNo}</div></div>
        <div class="info-card"><div class="info-label">Email</div><div class="info-value">${vendor.email}</div></div>
        <div class="info-card"><div class="info-label">Created At</div><div class="info-value">${new Date(vendor.createdAt).toLocaleString("en-IN")}</div></div>
      </div>
      </body></html>`;
    const win = window.open("", "_blank");
    if (!win) { alert("Popup blocked. Please allow popups for PDF download."); return; }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 600);
  };

  // ─── LOADING ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="vendor" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="text-5xl animate-spin mb-4">🏭</div>
              <p className="text-gray-500 font-medium">Loading vendor data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="vendor" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <p className="text-red-500 text-lg font-semibold">Vendor not found.</p>
              <button onClick={() => navigate("/vendor")} className="mt-4 bg-blue-900 text-white px-5 py-2 rounded-lg text-sm">
                ← Back to Vendor List
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="vendor" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0">

          {/* BACK */}
          <button onClick={() => navigate("/vendor")} className="text-blue-900 text-sm mb-4 hover:underline flex items-center gap-1">
            ← Back to Vendor List
          </button>

          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900 flex items-center gap-2">
                <span>🏭</span> {vendor.name}
              </h2>
              <p className="text-gray-500 text-sm mt-1">Vendor Details</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={handleDownloadPDF}
                className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition text-sm font-semibold flex items-center gap-2"
              >
                📄 Download PDF
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition text-sm font-semibold flex items-center gap-2"
              >
                🗑️ Delete
              </button>
            </div>
          </div>

          {msg && (
            <div className={`text-sm p-3 rounded-lg mb-4 font-medium ${msg.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              {msg}
            </div>
          )}

          {/* INFO CARDS — mirrors DCDCDetail layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Vendor Name</p>
              <p className="font-bold text-gray-800">{vendor.name}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">GST No.</p>
              <p className="font-bold text-gray-800">{vendor.gstNo}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Location</p>
              <p className="font-bold text-gray-800">{vendor.location}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Mobile No.</p>
              <p className="font-bold text-gray-800">{vendor.mobileNo}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Email</p>
              <p className="font-bold text-gray-800">{vendor.email}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Created At</p>
              <p className="font-bold text-gray-800">{new Date(vendor.createdAt).toLocaleString("en-IN")}</p>
            </div>
          </div>

          {/* ADDITIONAL INFO CARD — mirrors DCDCDetail "Scenario" card */}
          <div className="bg-white p-4 rounded-xl shadow mb-6">
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Vendor ID</p>
            <p className="text-gray-700 font-mono text-sm">{vendor.id}</p>
          </div>

        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">⚠️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete this Vendor?</h3>
              <p className="text-gray-500 text-sm">
                <strong>{vendor.name}</strong> will be permanently deleted. This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowDeleteModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm">
                Cancel
              </button>
              <button onClick={handleDeleteVendor} disabled={deleting}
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

export default VendorDetail;
