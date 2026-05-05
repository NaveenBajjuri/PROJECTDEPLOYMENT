// ============================================================
// src/pages/DCDCPage.js — DC-DC LIST PAGE
// Same interface as INSPage — list, search, delete, PDF
// ============================================================
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api     from "../api/api";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

function DCDCPage() {
  const navigate = useNavigate();
  const [dcdcList,    setDcdcList]    = useState([]);
  const [search,      setSearch]      = useState("");
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [user,        setUser]        = useState(null);
  const [deleteId,    setDeleteId]    = useState(null);
  const [deleting,    setDeleting]    = useState(false);
  const [deleteMsg,   setDeleteMsg]   = useState("");
  const [pdfLoading,  setPdfLoading]  = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const isAdmin = getRoleFromToken() === "Admin";

  useEffect(() => {
    fetchDCDC();
    api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
  }, []);

  const fetchDCDC = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/dcdc/all");
      setDcdcList(res.data);
    } catch (err) {
      setError("Failed to load DC-DC data. Please login again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const handleModuleClick = (mod) => {
    if (mod === "dcdc") return;
    if (mod === "ins")  { navigate("/ins"); return; }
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
      await api.delete(`/api/dcdc/${deleteId}`);
      setDcdcList((prev) => prev.filter((d) => d._id !== deleteId));
      setDeleteMsg("✅ DC-DC deleted successfully.");
      setTimeout(() => { setDeleteId(null); setDeleteMsg(""); }, 1500);
    } catch (err) {
      setDeleteMsg("❌ Failed to delete. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  // ── DOWNLOAD PDF ───────────────────────────────────────────
  const handleDownloadPDF = async (dcdc) => {
    setPdfLoading(dcdc._id);
    try {
      const res = await api.get(`/api/dcdc/${dcdc._id}`);
      await generatePDF(res.data);
    } catch (err) {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setPdfLoading(null);
    }
  };

  // ─── SVG Graph capture helper ───────────────────────────────
  const captureGraphSVG = (chartData2, graphDef) => {
    return new Promise((resolve) => {
      if (!chartData2 || chartData2.length === 0) { resolve(null); return; }
      const allValues = graphDef.lines.flatMap(l => chartData2.map(d => d[l.dataKey]).filter(v => v != null));
      const minV = allValues.length ? Math.min(...allValues) : 0;
      const maxV = allValues.length ? Math.max(...allValues) : 1;
      const range = maxV - minV || 1;
      const W = 640, H = 220, padL = 55, padB = 35, padT = 30, padR = 20;
      const iW = W - padL - padR, iH = H - padT - padB, n = chartData2.length;
      const toX = (i) => padL + (n <= 1 ? iW / 2 : (i / (n - 1)) * iW);
      const toY = (v) => padT + iH - ((v - minV) / range) * iH;
      let paths = "", legend = "";
      graphDef.lines.forEach((line, li) => {
        const pts = chartData2.map((d,i) => d[line.dataKey] != null ? [toX(i), toY(d[line.dataKey])] : null).filter(Boolean);
        if (pts.length > 1) { paths += `<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="${line.color}" stroke-width="2"/>`; pts.forEach(([cx,cy])=>{ paths+=`<circle cx="${cx}" cy="${cy}" r="3" fill="${line.color}"/>`; }); }
        legend += `<rect x="${padL+li*150}" y="${H+4}" width="12" height="12" fill="${line.color}"/><text x="${padL+li*150+16}" y="${H+14}" font-size="11" fill="#555">${line.name}</text>`;
      });
      let yLabels="",yGrid="";
      for(let i=0;i<=5;i++){const v=minV+(range*i/5);const y=toY(v);yLabels+=`<text x="${padL-6}" y="${y+4}" font-size="10" text-anchor="end" fill="#666">${v.toFixed(2)}</text>`;yGrid+=`<line x1="${padL}" y1="${y}" x2="${padL+iW}" y2="${y}" stroke="#eee" stroke-width="1"/>`;}
      let xLabels="";const step=Math.max(1,Math.floor(n/8));
      for(let i=0;i<n;i+=step){xLabels+=`<text x="${toX(i)}" y="${padT+iH+18}" font-size="10" text-anchor="middle" fill="#666">${chartData2[i].testPoint??i}</text>`;}
      const totalH=H+30;
      const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}"><rect width="${W}" height="${totalH}" fill="white"/>${yGrid}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT+iH}" stroke="#bbb" stroke-width="1"/><line x1="${padL}" y1="${padT+iH}" x2="${padL+iW}" y2="${padT+iH}" stroke="#bbb" stroke-width="1"/>${paths}${yLabels}${xLabels}${legend}</svg>`;
      const canvas=document.createElement("canvas");canvas.width=W;canvas.height=totalH;
      const ctx=canvas.getContext("2d"),img=new Image();
      img.onload=()=>{ctx.fillStyle="#fff";ctx.fillRect(0,0,W,totalH);ctx.drawImage(img,0,0);resolve(canvas.toDataURL("image/png"));};
      img.onerror=()=>resolve(null);
      img.src="data:image/svg+xml;base64,"+btoa(unescape(encodeURIComponent(svg)));
    });
  };

  const DCDC_GRAPH_DEFS = [
    { title: "Voltage — Vin, Vout vs Test Point", lines: [{ dataKey:"vin", name:"Vin (V)", color:"#6366f1" },{ dataKey:"vout", name:"Vout (V)", color:"#8b5cf6" }] },
    { title: "Current — Iin, Iout vs Test Point", lines: [{ dataKey:"iin", name:"Iin (A)", color:"#ef4444" },{ dataKey:"iout", name:"Iout (A)", color:"#f97316" }] },
    { title: "Efficiency (%) vs Test Point", lines: [{ dataKey:"efficiency", name:"Eff (%)", color:"#14b8a6" }] },
    { title: "Temperature (°C) vs Test Point", lines: [{ dataKey:"temp", name:"Temp (°C)", color:"#005f73" }] },
  ];

  const buildListChartData = (readings) => (readings||[]).map(r=>({
    testPoint:r.testPoint, vin:r.vin, vout:r.vout, iin:r.iin, iout:r.iout,
    efficiency:r.efficiency, temp:r.temp, ripple:r.ripple, load:r.load, freq:r.freq
  }));

  const DCDC_LIST_COLS = [
    { key: "vin", label: "Vin (V)" }, { key: "vout", label: "Vout (V)" },
    { key: "iin", label: "Iin (A)" }, { key: "iout", label: "Iout (A)" },
    { key: "efficiency", label: "Eff (%)" }, { key: "temp", label: "Temp (\u00b0C)" },
    { key: "ripple", label: "Ripple (mV)" }, { key: "load", label: "Load (%)" },
    { key: "freq", label: "Freq (kHz)" }, { key: "errCount", label: "ERR_CNT" },
  ];

  const generatePDF = async (dcdc) => {
    const sets = dcdc.sets || [];
    let graphSections = "";
    for (const set of sets) {
      const cData = buildListChartData(set.readings || []);
      const tableHeaders = ["Test Point", ...DCDC_LIST_COLS.map(c => c.label)].map(h => `<th style="border:1px solid #ddd;padding:6px 10px;background:#1e3a5f;color:white;font-size:11px;white-space:nowrap">${h}</th>`).join("");
      const tableRows = (set.readings || []).map(r =>
        `<tr>${["testPoint", ...DCDC_LIST_COLS.map(c=>c.key)].map(k => `<td style="border:1px solid #ddd;padding:5px 10px;font-size:11px;text-align:center">${r[k] !== null && r[k] !== undefined ? r[k] : "\u2014"}</td>`).join("")}</tr>`
      ).join("");
      const tableHTML = `<div style="overflow-x:auto;margin-bottom:20px"><table style="border-collapse:collapse;width:100%;min-width:700px"><thead><tr>${tableHeaders}</tr></thead><tbody>${tableRows}</tbody></table></div>`;
      let graphImgs = "";
      for (const gDef of DCDC_GRAPH_DEFS) {
        const imgData = await captureGraphSVG(cData, gDef);
        if (imgData) {
          graphImgs += `<div style="margin-bottom:18px"><h4 style="color:#1e3a5f;margin-bottom:6px;font-size:13px">${gDef.title}</h4><img src="${imgData}" style="width:100%;max-width:640px;border:1px solid #e5e7eb;border-radius:6px"/></div>`;
        } else {
          graphImgs += `<p style="color:#888;font-size:12px;margin-bottom:10px">\ud83d\udcca ${gDef.title} \u2014 No data</p>`;
        }
      }
      graphSections += `<div style="margin-top:28px;page-break-inside:avoid"><h3 style="color:#1e3a5f;border-bottom:2px solid #1e3a5f;padding-bottom:4px">${set.setName}</h3><p style="font-size:12px;color:#555;margin-bottom:12px">${(set.readings||[]).length} test point(s)</p>${tableHTML}${graphImgs}</div>`;
    }
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${dcdc.serialNumber} \u2014 DC-DC Report</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#222}h1{color:#1e3a5f}@media print{body{margin:16px}}</style></head><body><h1>DC-DC Converter Report: ${dcdc.serialNumber}</h1><div style="font-size:13px;margin-bottom:16px"><p><strong>Converter Model:</strong> ${dcdc.converterModel||"\u2014"}</p><p><strong>Manufacturer:</strong> ${dcdc.manufacturerName||"\u2014"}</p><p><strong>Part No.:</strong> ${dcdc.partNo||"\u2014"}</p><p><strong>Order No.:</strong> ${dcdc.orderNo||"\u2014"}</p><p><strong>Created:</strong> ${new Date(dcdc.createdAt).toLocaleDateString("en-IN")}</p></div><hr style="border-color:#1e3a5f"/>${graphSections}</body></html>`;
    const win = window.open("", "_blank");
    if (!win) { alert("Popup blocked. Please allow popups for PDF download."); return; }
    win.document.write(html); win.document.close(); win.focus();
    setTimeout(()=>{ win.print(); }, 800);
  };

  const filteredList = dcdcList.filter((d) =>
    d.serialNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="dcdc" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0">

          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900">DC-DC Details</h2>
              <p className="text-gray-500 text-sm mt-1">Manage all DC-DC Converter units</p>
            </div>
            <button
              onClick={() => navigate("/create-dcdc")}
              className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-2 text-sm"
            >
              <span>+</span> Create New DC-DC
            </button>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-1 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-yellow-700 text-xl">⚡</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Total DC-DC Units</p>
                <p className="text-3xl font-bold text-blue-900">{dcdcList.length}</p>
              </div>
            </div>

          </div>

          {/* SEARCH */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="🔍 Search DC-DC by serial number..."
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
              <p>Loading DC-DC units...</p>
            </div>
          )}

          {/* TABLE */}
          {!loading && !error && (
            <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
              {filteredList.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-medium">No DC-DC units found</p>
                  <p className="text-sm mt-1">{search ? "Try a different search" : "Create your first DC-DC unit"}</p>
                </div>
              ) : (
                <table className="w-full text-sm min-w-[600px]">
                  <thead className="bg-blue-900 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">#</th>
                      <th className="px-4 py-3 text-left">Serial Number</th>
                      <th className="px-4 py-3 text-left hidden sm:table-cell">Converter Model</th>
                      <th className="px-4 py-3 text-left hidden md:table-cell">Manufacturer</th>
                      <th className="px-4 py-3 text-left hidden md:table-cell">Created At</th>
                      <th className="px-4 py-3 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredList.map((dcdc, index) => (
                      <tr key={dcdc._id} className="border-b hover:bg-blue-50 transition">
                        <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                        <td className="px-4 py-3 font-semibold text-blue-800">{dcdc.serialNumber}</td>
                        <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">
                          {dcdc.converterModel || <span className="text-gray-300 italic">—</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                          {dcdc.manufacturerName || <span className="text-gray-300 italic">—</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                          {new Date(dcdc.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => navigate(`/dcdc/${dcdc._id}`)}
                              className="bg-blue-900 text-white px-3 py-1.5 rounded-lg hover:bg-blue-800 transition text-xs font-semibold"
                            >
                              View →
                            </button>
                            <button
                              onClick={() => handleDownloadPDF(dcdc)}
                              disabled={pdfLoading === dcdc._id}
                              className="bg-orange-500 text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 transition text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                            >
                              {pdfLoading === dcdc._id ? "⏳" : "📄"} PDF
                            </button>
                            <button
                              onClick={() => confirmDelete(dcdc._id)}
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
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete DC-DC?</h3>
              <p className="text-gray-500 text-sm">
                This will permanently delete this DC-DC unit and all its test data. This action cannot be undone.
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

export default DCDCPage;
