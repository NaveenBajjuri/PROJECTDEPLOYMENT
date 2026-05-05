// ============================================================
// src/pages/INSPage.js — INS LIST PAGE
// UPDATED: Delete button, Download PDF, responsive layout
// ============================================================
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api     from "../api/api";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

function INSPage() {
  const navigate = useNavigate();
  const [insList,     setInsList]     = useState([]);
  const [search,      setSearch]      = useState("");
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [user,        setUser]        = useState(null);
  const [deleteId,    setDeleteId]    = useState(null);
  const [deleting,    setDeleting]    = useState(false);
  const [deleteMsg,   setDeleteMsg]   = useState("");
  const [pdfLoading,  setPdfLoading]  = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true); // id of INS being PDF-exported

  const isAdmin = getRoleFromToken() === "Admin";

  useEffect(() => {
    fetchINS();
    api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
  }, []);

  const fetchINS = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/ins/all");
      setInsList(res.data);
    } catch (err) {
      setError("Failed to load INS data. Please login again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const handleModuleClick = (mod) => {
    if (mod === "ins") return;
    if (mod === "dcdc") { navigate("/dcdc"); return; }
    if (mod === "imu")  { navigate("/imu"); return; }
    if (mod === "calibration") { navigate("/calibration"); return; }
    if (mod === "approvals") { navigate("/admin"); return; }
    if (mod === "users") { navigate("/admin"); return; }
    if (mod === "vendor") { navigate("/vendor"); return; }
    if (mod === "demands") { navigate("/demands"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // ── DELETE ─────────────────────────────────────────────────
  const confirmDelete = (id) => { setDeleteId(id); setDeleteMsg(""); };
  const cancelDelete  = ()   => { setDeleteId(null); setDeleteMsg(""); };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/api/ins/${deleteId}`);
      setInsList((prev) => prev.filter((ins) => ins._id !== deleteId));
      setDeleteMsg("✅ INS deleted successfully.");
      setTimeout(() => { setDeleteId(null); setDeleteMsg(""); }, 1500);
    } catch (err) {
      setDeleteMsg("❌ Failed to delete. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  // ── DOWNLOAD PDF ───────────────────────────────────────────
  const handleDownloadPDF = async (ins) => {
    setPdfLoading(ins._id);
    try {
      // Fetch full INS data (with sets/readings)
      const res = await api.get(`/api/ins/${ins._id}`);
      const full = res.data;
      generatePDF(full);
    } catch (err) {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setPdfLoading(null);
    }
  };

  const generatePDF = async (ins) => {
    const sets = ins.sets || [];
    const reportDate = new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" });

    const infoRow = (label, value) =>
      `<tr>
         <td style="padding:7px 16px 7px 0;font-size:13px;font-weight:600;color:#1e3a5f;white-space:nowrap;vertical-align:top;width:180px">${label}</td>
         <td style="padding:7px 0;font-size:13px;color:#333;vertical-align:top">: &nbsp;${value || "—"}</td>
       </tr>`;

    const biasValueRows = (biasObj, sensorLabel) => {
      if (!biasObj) return infoRow(`${sensorLabel} Bias`, "<span style='color:#aaa;font-style:italic'>No data</span>");
      return ["x","y","z"].map(axis =>
        infoRow(`${sensorLabel} Bias ${axis.toUpperCase()}`,
          `<span style="font-family:monospace">${biasObj[axis] !== null && biasObj[axis] !== undefined ? Number(biasObj[axis]).toFixed(8) : "N/A"}</span>`)
      ).join("");
    };

    const matrixBlock = (matrix, label) => {
      if (!matrix || !Array.isArray(matrix)) return "";
      const AL = ["X","Y","Z"];
      const hdr = AL.map(l => `<th style="border:1px solid #d1d5db;padding:6px 12px;background:#1e3a5f;color:#fff;font-size:11px;text-align:center">${l}</th>`).join("");
      const rowsHtml = matrix.map((rv, i) =>
        `<tr>${`<td style="border:1px solid #d1d5db;padding:6px 12px;background:#1e3a5f;color:#fff;font-size:11px;font-weight:700;text-align:center">${AL[i]}</td>`}
         ${rv.map((c,j)=>`<td style="border:1px solid #d1d5db;padding:6px 12px;font-size:11px;font-family:monospace;text-align:center;${i===j?"background:#eef2ff;font-weight:700;color:#1e3a5f":"color:#374151"}">${typeof c==="number"?c.toFixed(8):"N/A"}</td>`).join("")}</tr>`
      ).join("");
      return `<div style="margin-bottom:20px">
        <p style="font-size:12px;font-weight:700;color:#1e3a5f;margin:0 0 6px 0;text-transform:uppercase;letter-spacing:0.04em">${label}</p>
        <table style="border-collapse:collapse">
          <thead><tr><th style="border:1px solid #d1d5db;padding:6px 12px;background:#1e3a5f;color:#fff;font-size:11px"></th>${hdr}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
    };

    let setSections = "";
    if (sets.length === 0) {
      setSections = `<p style="font-size:13px;color:#888;font-style:italic;margin-top:16px">No calibration sets found for this INS unit.</p>`;
    } else {
      sets.forEach((set, idx) => {
        const numFiles = (set.readings || []).length;
        const createdDate = ins.createdAt ? new Date(ins.createdAt).toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" }) : "—";
        const gyroBias = set.gyroBias || null;
        const accBias = set.accBias || null;
        const gyroMisalignment = set.gyroMisalignment || null;
        const accMisalignment = set.accMisalignment || null;
        const hasOutput = gyroBias || accBias;

        const biasBlock = hasOutput
          ? `<table style="border-collapse:collapse;width:100%"><tbody>
               ${biasValueRows(gyroBias, "Gyro")}
               ${biasValueRows(accBias, "Acc")}
             </tbody></table>`
          : `<p style="font-size:12px;color:#888;font-style:italic;margin:4px 0">No output data available for this set.</p>`;

        setSections += `
          <div style="margin-top:24px;page-break-inside:avoid">
            <div style="background:#1e3a5f;color:#fff;padding:10px 18px;border-radius:6px 6px 0 0">
              <span style="font-size:14px;font-weight:700">Set ${idx + 1} &nbsp;·&nbsp; ${set.setName}</span>
            </div>
            <div style="border:1px solid #d1d5db;border-top:none;border-radius:0 0 6px 6px;padding:18px 20px">
              <table style="border-collapse:collapse;width:100%;margin-bottom:16px">
                <tbody>
                  ${infoRow("Set Number", idx + 1)}
                  ${infoRow("Set Name", set.setName)}
                  ${infoRow("Number of Readings", numFiles)}
                  ${infoRow("Created Date", createdDate)}
                </tbody>
              </table>
              <div style="border-top:1px solid #e5e7eb;padding-top:14px;margin-top:4px">
                <p style="font-size:13px;font-weight:700;color:#1e3a5f;margin:0 0 10px 0;text-transform:uppercase;letter-spacing:0.04em">Bias Values</p>
                ${biasBlock}
              </div>
              ${hasOutput ? `
              <div style="border-top:1px solid #e5e7eb;padding-top:14px;margin-top:14px">
                <p style="font-size:13px;font-weight:700;color:#1e3a5f;margin:0 0 14px 0;text-transform:uppercase;letter-spacing:0.04em">Misalignment Matrices</p>
                <div style="display:flex;gap:40px;flex-wrap:wrap">
                  ${matrixBlock(gyroMisalignment, "Gyro Misalignment Matrix")}
                  ${matrixBlock(accMisalignment, "Acc Misalignment Matrix")}
                </div>
              </div>` : ""}
            </div>
          </div>`;
      });
    }

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>INS Report — ${ins.serialNumber}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; margin: 40px; color: #111; background: #fff; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div style="background:#1e3a5f;color:#fff;padding:14px 20px;border-radius:8px;margin-bottom:20px">
    <h1 style="margin:0;font-size:22px;color:#fff">INS Calibration Report</h1>
    <p style="margin:4px 0 0 0;font-size:13px;color:#93c5fd">Serial Number: ${ins.serialNumber}</p>
  </div>
  <div style="border:1px solid #d1d5db;border-radius:6px;padding:16px 20px;background:#f8fafc;margin-bottom:20px">
    <table style="border-collapse:collapse;width:100%">
      <tbody>
        ${infoRow("Serial Number", ins.serialNumber)}
        ${infoRow("INS Model", ins.insModel)}
        ${infoRow("Part No.", ins.partNo)}
        ${infoRow("Order No.", ins.orderNo)}
        ${infoRow("Scenario", ins.scenario || "Not specified")}
        ${infoRow("DC-DC Converter", ins.dcdcConverter)}
        ${infoRow("IMU", ins.imu)}
        ${infoRow("Created Date", new Date(ins.createdAt).toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" }))}
        ${infoRow("Report Generated", reportDate)}
        ${infoRow("Total Sets", sets.length)}
      </tbody>
    </table>
  </div>
  <hr style="border:none;border-top:2px solid #1e3a5f;margin:20px 0"/>
  <h2 style="color:#1e3a5f;font-size:16px;margin:0 0 4px 0">Calibration Sets</h2>
  <p style="color:#64748b;font-size:12px;margin:0 0 8px 0">Bias and misalignment output for each calibration set</p>
  ${setSections}
</body>
</html>`;

    const win = window.open("", "_blank");
    if (!win) { alert("Popup blocked. Please allow popups for PDF download."); return; }
    win.document.write(html); win.document.close(); win.focus();
    setTimeout(()=>{ win.print(); }, 800);
  };

  const filteredINS = insList.filter((ins) =>
    ins.serialNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="ins" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0">

          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900">INS Details</h2>
              <p className="text-gray-500 text-sm mt-1">Manage all Inertial Navigation System units</p>
            </div>
            <button
              onClick={() => navigate("/create-ins")}
              className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-2 text-sm"
            >
              <span>+</span> Create New INS
            </button>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-blue-900 text-xl">🛰️</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Total INS Units</p>
                <p className="text-3xl font-bold text-blue-900">{insList.length}</p>
              </div>
            </div>
          </div>

          {/* SEARCH */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="🔍 Search INS by serial number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border p-3 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl mb-4">{error}</div>
          )}

          {loading && (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3 animate-spin">⚙️</div>
              <p>Loading INS units...</p>
            </div>
          )}

          {/* TABLE */}
          {!loading && !error && (
            <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
              {filteredINS.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-medium">No INS units found</p>
                  <p className="text-sm mt-1">{search ? "Try a different search" : "Create your first INS unit"}</p>
                </div>
              ) : (
                <table className="w-full text-sm min-w-[600px]">
                  <thead className="bg-blue-900 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">#</th>
                      <th className="px-4 py-3 text-left">Serial Number</th>
                      <th className="px-4 py-3 text-left hidden sm:table-cell">Scenario</th>
                      <th className="px-4 py-3 text-left hidden md:table-cell">Created At</th>
                      <th className="px-4 py-3 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredINS.map((ins, index) => (
                      <tr key={ins._id} className="border-b hover:bg-blue-50 transition">
                        <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                        <td className="px-4 py-3 font-semibold text-blue-800">{ins.serialNumber}</td>
                        <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">
                          {ins.scenario || <span className="text-gray-300 italic">No scenario</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                          {new Date(ins.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => navigate(`/ins/${ins._id}`)}
                              className="bg-blue-900 text-white px-3 py-1.5 rounded-lg hover:bg-blue-800 transition text-xs font-semibold"
                            >
                              View →
                            </button>
                            <button
                              onClick={() => handleDownloadPDF(ins)}
                              disabled={pdfLoading === ins._id}
                              className="bg-orange-500 text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 transition text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                            >
                              {pdfLoading === ins._id ? "⏳" : "📄"} PDF
                            </button>
                            <button
                              onClick={() => confirmDelete(ins._id)}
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
          )}
        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">🗑️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete INS?</h3>
              <p className="text-gray-500 text-sm">
                This will permanently delete this INS unit and all its calibration data. This action cannot be undone.
              </p>
            </div>
            {deleteMsg && (
              <div className={`text-sm p-3 rounded-lg mb-4 text-center font-medium
                ${deleteMsg.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                {deleteMsg}
              </div>
            )}
            <div className="flex gap-3 justify-center">
              <button
                onClick={cancelDelete}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 bg-red-600 text-white px-5 py-2.5 rounded-lg hover:bg-red-700 transition font-semibold text-sm disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default INSPage;
