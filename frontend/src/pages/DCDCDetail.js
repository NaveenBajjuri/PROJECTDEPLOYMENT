// ============================================================
// src/pages/DCDCDetail.js — DC-DC DETAIL PAGE
// Mirrors INSDetail exactly:
//   - Sets with tabs
//   - Folder upload (each file → one set)
//   - Editable data table (DC-DC columns)
//   - Quick graphs (Voltage, Current, Efficiency, Temp)
//   - Custom axis graph
//   - Neural network placeholder
//   - Delete DC-DC with confirmation modal
//   - Download PDF
// ============================================================

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine
} from "recharts";
import api     from "../api/api";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

// ─── DC-DC SENSOR COLUMNS ─────────────────────────────────────
const SENSOR_COLUMNS = [
  { key: "vin",        label: "Vin (V)"     },
  { key: "vout",       label: "Vout (V)"    },
  { key: "iin",        label: "Iin (A)"     },
  { key: "iout",       label: "Iout (A)"    },
  { key: "efficiency", label: "Eff (%)"     },
  { key: "temp",       label: "Temp (°C)"   },
  { key: "ripple",     label: "Ripple (mV)" },
  { key: "load",       label: "Load (%)"    },
  { key: "freq",       label: "Freq (kHz)"  },
  { key: "errCount",   label: "ERR_CNT"     }
];

// eslint-disable-next-line no-unused-vars
const AXIS_OPTIONS = SENSOR_COLUMNS.slice(0, 6).map((c, i) => ({
  no: i + 1,
  key: c.key,
  label: c.label
}));

// eslint-disable-next-line no-unused-vars
const AXIS_COLORS = ["#6366f1","#ef4444","#f97316","#14b8a6","#8b5cf6","#eab308"];

// ─── QUICK GRAPH DEFINITIONS ──────────────────────────────────
const QUICK_GRAPHS = [
  {
    key:   "voltage",
    label: "📈 Voltage",
    title: "Voltage — Vin, Vout vs Test Point",
    lines: [
      { dataKey: "vin",  name: "Vin (V)",  color: "#6366f1" },
      { dataKey: "vout", name: "Vout (V)", color: "#8b5cf6" }
    ]
  },
  {
    key:   "current",
    label: "📈 Current",
    title: "Current — Iin, Iout vs Test Point",
    lines: [
      { dataKey: "iin",  name: "Iin (A)",  color: "#ef4444" },
      { dataKey: "iout", name: "Iout (A)", color: "#f97316" }
    ]
  },
  {
    key:   "efficiency",
    label: "📈 Efficiency",
    title: "Efficiency (%) vs Test Point",
    lines: [
      { dataKey: "efficiency", name: "Eff (%)", color: "#14b8a6" }
    ]
  },
  {
    key:   "temp",
    label: "🌡️ Temp",
    title: "Temperature (°C) vs Test Point",
    lines: [
      { dataKey: "temp", name: "Temp (°C)", color: "#005f73" }
    ]
  }
];

function buildChartData(readings) {
  return readings.map((row) => {
    const point = { testPoint: row.testPoint };
    SENSOR_COLUMNS.forEach(({ key }) => {
      if (row[key] !== null && row[key] !== undefined) point[key] = row[key];
    });
    return point;
  });
}

// ─── Quick Graph Component ─────────────────────────────────────
function SensorGraph({ graphDef, chartData, highlightValue }) {
  if (!chartData || chartData.length === 0) {
    return <p className="text-gray-400 text-sm mt-4">No data available. Import or enter data first.</p>;
  }
  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">{graphDef.title}</h3>
      <p className="text-sm text-gray-400 mb-4">X-axis = Test Point &nbsp;|&nbsp; Y-axis = Measured value</p>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="testPoint" label={{ value: "Test Point", position: "insideBottom", offset: -15 }} tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [value !== undefined ? value.toFixed(4) : "—", name]}
            labelFormatter={(label) => "Test Point: " + label}
          />
          <Legend verticalAlign="top" height={36} />
          {highlightValue !== "" && !isNaN(parseFloat(highlightValue)) && (
            <ReferenceLine y={parseFloat(highlightValue)} stroke="#f43f5e" strokeDasharray="5 5"
              label={{ value: `= ${highlightValue}`, fill: "#f43f5e", fontSize: 11 }} />
          )}
          {graphDef.lines.map((line) => (
            <Line key={line.dataKey} type="monotone" dataKey={line.dataKey} name={line.name}
              stroke={line.color} strokeWidth={2} dot={{ r: 4, fill: line.color }}
              activeDot={{ r: 6 }} connectNulls={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────
function DCDCDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [dcdc,          setDcdc]          = useState(null);
  const [activeSet,     setActiveSet]     = useState(0);
  const [editReadings,  setEditReadings]  = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [saving,        setSaving]        = useState(false);
  const [addingSet,     setAddingSet]     = useState(false);
  const [msg,           setMsg]           = useState("");
  const [activeTab,     setActiveTab]     = useState("table");
  const [user,          setUser]          = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting,      setDeleting]      = useState(false);
  const [sidebarOpen,   setSidebarOpen]   = useState(true);
  const [pdfGenerating, setPdfGenerating] = useState(false);

  // Upload
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadFiles,     setUploadFiles]     = useState([]);
  const [uploading,       setUploading]       = useState(false);
  const [uploadMsg,       setUploadMsg]       = useState("");
  const [setUploadDates,  setSetUploadDates]  = useState({});
  const folderInputRef = useRef(null);

  // Graphs
  const [highlightValue, setHighlightValue] = useState("");
  // eslint-disable-next-line no-unused-vars
  const [filterAxis, setFilterAxis] = useState("");

  const isAdmin = getRoleFromToken() === "Admin";

  const fetchDCDC = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/dcdc/${id}`);
      setDcdc(res.data);
      if (res.data.sets && res.data.sets.length > 0) {
        setEditReadings(res.data.sets[0].readings || []);
      }
    } catch (err) {
      setMsg("❌ Failed to load DC-DC data.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDCDC();
    api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
  }, [fetchDCDC]);

  // Sync editReadings when activeSet changes
  useEffect(() => {
    if (dcdc && dcdc.sets && dcdc.sets[activeSet]) {
      setEditReadings(dcdc.sets[activeSet].readings || []);
    }
  }, [activeSet, dcdc]);

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const handleModuleClick = (mod) => {
    if (mod === "dcdc") { navigate("/dcdc"); return; }
    if (mod === "ins")  { navigate("/ins"); return; }
    if (mod === "imu")  { navigate("/imu"); return; }
    if (mod === "calibration") { navigate("/calibration"); return; }
    if (mod === "approvals") { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  const currentSetName    = dcdc?.sets?.[activeSet]?.setName || "Set1";
  const chartData         = buildChartData(editReadings);
  const currentQuickGraph = QUICK_GRAPHS.find((g) => g.key === activeTab);
  const uploadDateForSet  = setUploadDates[currentSetName];

  // ── CELL EDIT ─────────────────────────────────────────────
  const handleCellChange = (rowIdx, colKey, value) => {
    setEditReadings((prev) => {
      const updated = [...prev];
      updated[rowIdx] = {
        ...updated[rowIdx],
        [colKey]: value === "" ? null : parseFloat(value)
      };
      return updated;
    });
  };

  // ── SAVE DATA ─────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    setMsg("");
    try {
      await api.put(`/api/dcdc/${id}/data`, {
        setName:  currentSetName,
        readings: editReadings
      });
      setMsg("✅ Data saved successfully!");
      setTimeout(() => setMsg(""), 3000);
    } catch (err) {
      setMsg("❌ Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // ── ADD SET ───────────────────────────────────────────────
  const handleAddSet = async () => {
    setAddingSet(true);
    setMsg("");
    try {
      const res = await api.post(`/api/dcdc/${id}/addset`);
      setDcdc(res.data.dcdc);
      setActiveSet(res.data.dcdc.sets.length - 1);
      setMsg(`✅ ${res.data.message}`);
      setTimeout(() => setMsg(""), 3000);
    } catch (err) {
      setMsg("❌ Failed to add set.");
    } finally {
      setAddingSet(false);
    }
  };

  // ── DELETE DC-DC ──────────────────────────────────────────
  const handleDeleteDCDC = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/dcdc/${id}`);
      navigate("/dcdc");
    } catch (err) {
      setMsg("❌ Failed to delete DC-DC.");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  // ── CAPTURE GRAPH AS IMAGE (SVG→Canvas) ──────────────────
  const captureGraphSVG = (chartData2, graphDef) => {
    return new Promise((resolve) => {
      if (!chartData2 || chartData2.length === 0) { resolve(null); return; }
      const allValues = graphDef.lines.flatMap(l => chartData2.map(d => d[l.dataKey]).filter(v => v != null));
      const minV = allValues.length ? Math.min(...allValues) : 0;
      const maxV = allValues.length ? Math.max(...allValues) : 1;
      const range = maxV - minV || 1;
      const W = 640, H = 220, padL = 55, padB = 35, padT = 30, padR = 20;
      const iW = W - padL - padR, iH = H - padT - padB;
      const n = chartData2.length;
      const toX = (i) => padL + (n <= 1 ? iW / 2 : (i / (n - 1)) * iW);
      const toY = (v) => padT + iH - ((v - minV) / range) * iH;
      let paths = "", legend = "";
      graphDef.lines.forEach((line, li) => {
        const validPts = chartData2.map((d, i) => d[line.dataKey] != null ? [toX(i), toY(d[line.dataKey])] : null).filter(Boolean);
        if (validPts.length > 1) {
          paths += `<polyline points="${validPts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${line.color}" stroke-width="2"/>`;
          validPts.forEach(([cx, cy]) => { paths += `<circle cx="${cx}" cy="${cy}" r="3" fill="${line.color}"/>`; });
        }
        legend += `<rect x="${padL + li * 150}" y="${H + 4}" width="12" height="12" fill="${line.color}"/>` +
                  `<text x="${padL + li * 150 + 16}" y="${H + 14}" font-size="11" fill="#555">${line.name}</text>`;
      });
      const yTicks = 5;
      let yLabels = "", yGrid = "";
      for (let i = 0; i <= yTicks; i++) {
        const v = minV + (range * i / yTicks);
        const y = toY(v);
        yLabels += `<text x="${padL - 6}" y="${y + 4}" font-size="10" text-anchor="end" fill="#666">${v.toFixed(2)}</text>`;
        yGrid += `<line x1="${padL}" y1="${y}" x2="${padL + iW}" y2="${y}" stroke="#eee" stroke-width="1"/>`;
      }
      const step = Math.max(1, Math.floor(n / 8));
      let xLabels = "";
      for (let i = 0; i < n; i += step) {
        xLabels += `<text x="${toX(i)}" y="${padT + iH + 18}" font-size="10" text-anchor="middle" fill="#666">${chartData2[i].testPoint ?? i}</text>`;
      }
      const totalH = H + 30;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}"><rect width="${W}" height="${totalH}" fill="white"/>${yGrid}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + iH}" stroke="#bbb" stroke-width="1"/><line x1="${padL}" y1="${padT + iH}" x2="${padL + iW}" y2="${padT + iH}" stroke="#bbb" stroke-width="1"/>${paths}${yLabels}${xLabels}${legend}</svg>`;
      const canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = totalH;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.onload = () => { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, totalH); ctx.drawImage(img, 0, 0); resolve(canvas.toDataURL("image/png")); };
      img.onerror = () => resolve(null);
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
    });
  };

  // ── DOWNLOAD PDF with TABLES + GRAPHS ──────────────────────────────
  const handleDownloadPDF = async () => {
    if (!dcdc) return;
    setPdfGenerating(true);
    try {
      const sets = dcdc.sets || [];
      let graphSections = "";
      for (const set of sets) {
        const cData = buildChartData(set.readings || []);
        // Build table HTML
        const tableHeaders = ["Test Point", ...SENSOR_COLUMNS.map(c => c.label)].map(h => `<th style="border:1px solid #ddd;padding:6px 10px;background:#1e3a5f;color:white;font-size:11px;white-space:nowrap">${h}</th>`).join("");
        const tableRows = (set.readings || []).map(r =>
          `<tr>${["testPoint", ...SENSOR_COLUMNS.map(c=>c.key)].map(k => `<td style="border:1px solid #ddd;padding:5px 10px;font-size:11px;text-align:center">${r[k] !== null && r[k] !== undefined ? r[k] : "—"}</td>`).join("")}</tr>`
        ).join("");
        const tableHTML = `<div style="overflow-x:auto;margin-bottom:20px"><table style="border-collapse:collapse;width:100%;min-width:700px"><thead><tr>${tableHeaders}</tr></thead><tbody>${tableRows}</tbody></table></div>`;
        let graphImgs = "";
        for (const gDef of QUICK_GRAPHS) {
          const imgData = await captureGraphSVG(cData, gDef);
          if (imgData) {
            graphImgs += `<div style="margin-bottom:18px"><h4 style="color:#1e3a5f;margin-bottom:6px;font-size:13px">${gDef.title}</h4><img src="${imgData}" style="width:100%;max-width:640px;border:1px solid #e5e7eb;border-radius:6px"/></div>`;
          } else {
            graphImgs += `<p style="color:#888;font-size:12px;margin-bottom:10px">📊 ${gDef.title} — No data available</p>`;
          }
        }
        graphSections += `<div style="margin-top:28px;page-break-inside:avoid"><h3 style="color:#1e3a5f;border-bottom:2px solid #1e3a5f;padding-bottom:4px">${set.setName}</h3><p style="font-size:12px;color:#555;margin-bottom:12px">${(set.readings||[]).length} test point(s)</p>${tableHTML}${graphImgs}</div>`;
      }
      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${dcdc.serialNumber} — DC-DC Report</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#222}h1{color:#1e3a5f}@media print{body{margin:16px}}</style></head><body><h1>DC-DC Converter Report: ${dcdc.serialNumber}</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;font-size:13px"><p><strong>Converter Model:</strong> ${dcdc.converterModel || "—"}</p><p><strong>Part No.:</strong> ${dcdc.partNo || "—"}</p><p><strong>Order No.:</strong> ${dcdc.orderNo || "—"}</p><p><strong>Scenario:</strong> ${dcdc.scenario || "Not specified"}</p><p><strong>Created:</strong> ${new Date(dcdc.createdAt).toLocaleDateString("en-IN")}</p></div><hr style="border-color:#1e3a5f;margin-bottom:8px"/>${graphSections}</body></html>`;
      const win = window.open("", "_blank");
      if (!win) { alert("Popup blocked. Please allow popups for PDF download."); return; }
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 800);
    } finally {
      setPdfGenerating(false);
    }
  };


  // ── FOLDER UPLOAD ─────────────────────────────────────────
  const handleFolderSelect = (e) => {
    setUploadFiles(Array.from(e.target.files));
    setUploadMsg("");
  };

  const handleFolderUpload = async () => {
    if (!uploadFiles.length) return;
    setUploading(true);
    setUploadMsg("");
    try {
      const validExts = ["pdf","docx","doc","txt","tsv"];
      const sorted = Array.from(uploadFiles)
        .filter((f) => validExts.includes(f.name.toLowerCase().split(".").pop()))
        .sort((a, b) => a.name.localeCompare(b.name));

      if (sorted.length === 0) {
        setUploadMsg("❌ No valid files found. Accepted: PDF, DOCX, TXT, TSV.");
        setUploading(false);
        return;
      }

      const formData = new FormData();
      sorted.forEach((f) => formData.append("files", f));

      const res = await api.post(`/api/dcdc-upload/dcdc/${id}/folder`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setDcdc(res.data.dcdc);
      const now = new Date().toLocaleString("en-IN");
      const newDates = {};
      (res.data.results || []).forEach((r) => { newDates[r.set] = now; });
      setSetUploadDates((prev) => ({ ...prev, ...newDates }));

      const errText = res.data.errors?.length
        ? `\n⚠️ Errors: ${res.data.errors.join("; ")}`
        : "";
      setUploadMsg(`✅ Uploaded ${res.data.results?.length || 0} file(s) → ${(res.data.results || []).map((r) => `${r.set} (${r.rows} rows)`).join(", ")}${errText}`);
      setUploadFiles([]);
      if (folderInputRef.current) folderInputRef.current.value = "";

      // refresh to active set
      if (res.data.dcdc.sets && res.data.dcdc.sets[activeSet]) {
        setEditReadings(res.data.dcdc.sets[activeSet].readings || []);
      }
    } catch (err) {
      setUploadMsg("❌ Upload failed: " + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };


  // ─── LOADING ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="dcdc" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="text-5xl animate-spin mb-4">⚙️</div>
              <p className="text-gray-500 font-medium">Loading DC-DC data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!dcdc) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="dcdc" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <p className="text-red-500 text-lg font-semibold">DC-DC unit not found.</p>
              <button onClick={() => navigate("/dcdc")} className="mt-4 bg-blue-900 text-white px-5 py-2 rounded-lg text-sm">
                ← Back to DC-DC List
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
        <Sidebar activeModule="dcdc" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0">

          {/* BACK + HEADER */}
          <button onClick={() => navigate("/dcdc")} className="text-blue-900 text-sm mb-4 hover:underline flex items-center gap-1">
            ← Back to DC-DC List
          </button>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900 flex items-center gap-2">
                <span>⚡</span> {dcdc.serialNumber}
              </h2>
              <p className="text-gray-500 text-sm mt-1">DC-DC Converter Unit Details</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={handleDownloadPDF}
                disabled={pdfGenerating}
                className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
              >
                {pdfGenerating ? "⏳ Generating..." : "📄 Download PDF"}
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition text-sm font-semibold flex items-center gap-2"
              >
                🗑️ Delete
              </button>
            </div>
          </div>

          {/* INFO CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Converter Model</p>
              <p className="font-bold text-gray-800">{dcdc.converterModel || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Part No.</p>
              <p className="font-bold text-gray-800">{dcdc.partNo || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Order No.</p>
              <p className="font-bold text-gray-800">{dcdc.orderNo || "—"}</p>
            </div>
          </div>

          {/* SCENARIO */}
          <div className="bg-white p-4 rounded-xl shadow mb-6">
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Scenario</p>
            <p className="text-gray-700">{dcdc.scenario || <span className="text-gray-400 italic">No scenario specified</span>}</p>
          </div>

          {/* SETS HEADER */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-2">
            <h3 className="text-lg font-bold text-gray-700">
              Test Sets — <span className="text-blue-900">{dcdc.sets.length} set(s)</span>
            </h3>
            <button onClick={handleAddSet} disabled={addingSet}
              className="bg-purple-700 text-white px-4 py-2 rounded-lg hover:bg-purple-800 transition text-sm font-semibold disabled:opacity-50">
              {addingSet ? "Adding..." : "+ Add Set"}
            </button>
          </div>

          {/* SET TABS */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {dcdc.sets.map((set, index) => (
              <div key={set.setName} className="flex flex-col items-center">
                <button
                  onClick={() => setActiveSet(index)}
                  className={"px-5 py-2 rounded-full text-sm font-semibold transition " +
                    (activeSet === index
                      ? "bg-blue-900 text-white shadow"
                      : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")}
                >
                  {set.setName}
                </button>
                {setUploadDates[set.setName] && (
                  <span className="text-xs text-green-600 mt-0.5">📅 {setUploadDates[set.setName].split(",")[0]}</span>
                )}
              </div>
            ))}
          </div>

          {/* VIEW TAB SWITCHER */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <button onClick={() => setActiveTab("table")}
              className={"px-4 py-2 rounded-lg text-sm font-semibold transition " +
                (activeTab === "table" ? "bg-blue-900 text-white" : "bg-white text-gray-600 hover:bg-gray-200")}>
              📋 Data Table
            </button>
            {QUICK_GRAPHS.map((graph) => (
              <button key={graph.key} onClick={() => setActiveTab(graph.key)}
                className={"px-4 py-2 rounded-lg text-sm font-semibold transition " +
                  (activeTab === graph.key ? "bg-blue-900 text-white" : "bg-white text-gray-600 hover:bg-gray-200")}>
                {graph.label}
              </button>
            ))}
          </div>

          {/* GENERAL MESSAGE */}
          {msg && (
            <div className={"p-3 rounded-lg mb-4 text-sm font-medium " +
              (msg.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
              {msg}
            </div>
          )}

          {/* ── FOLDER UPLOAD PANEL ───────────────────────────── */}
          {activeTab === "table" && (
            <div className="mb-4">
              <button
                onClick={() => { setShowUploadPanel((p) => !p); setUploadMsg(""); }}
                className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold">
                <span>📁</span>
                {showUploadPanel ? "Hide Folder Import" : "Import Calibration Folder"}
              </button>

              {uploadDateForSet && (
                <p className="text-xs text-green-600 mt-2 font-medium">
                  📅 Last uploaded to <strong>{currentSetName}</strong>: {uploadDateForSet}
                </p>
              )}

              {showUploadPanel && (
                <div className="mt-3 bg-white border border-indigo-100 rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-gray-800 mb-1">Import DC-DC Test Folder</h4>
                  <p className="text-sm text-gray-500 mb-1">
                    Select a folder with your test data files. <strong>Each file becomes its own Set</strong> — 5 files → Set1…Set5.
                  </p>
                  <p className="text-xs text-indigo-500 mb-4 font-medium">
                    📌 Files are assigned alphabetically: file_01 → Set1, file_02 → Set2, etc.
                  </p>

                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4 overflow-x-auto">
                    <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Expected column order in files:</p>
                    <p className="text-xs font-mono text-gray-600 bg-white border border-gray-200 rounded p-2">
                      TestPoint | Vin | Vout | Iin | Iout | Efficiency | Temp | Ripple | Load | Freq | ERR_CNT (optional)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                      <span>📂</span> Select Folder
                      <input ref={folderInputRef} type="file" multiple webkitdirectory="" directory=""
                        accept=".txt,.pdf,.doc,.docx,.tsv" onChange={handleFolderSelect} className="hidden" />
                    </label>
                    <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                      <span>📄</span> Select Files
                      <input type="file" multiple accept=".txt,.pdf,.doc,.docx,.tsv" onChange={handleFolderSelect} className="hidden" />
                    </label>
                    {uploadFiles.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-green-600 font-medium">✓ {uploadFiles.length} file(s) selected</span>
                        <button onClick={() => { setUploadFiles([]); if (folderInputRef.current) folderInputRef.current.value = ""; setUploadMsg(""); }}
                          className="text-gray-400 hover:text-red-500 text-xs">✕ Clear</button>
                      </div>
                    )}
                    <button onClick={handleFolderUpload} disabled={uploading || !uploadFiles.length}
                      className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold disabled:opacity-40 flex items-center gap-2">
                      {uploading ? <><span className="animate-spin inline-block">⚙️</span> Processing...</> : "🚀 Upload & Create Sets"}
                    </button>
                  </div>

                  {uploadFiles.length > 0 && (() => {
                    const validExts = ["pdf","docx","doc","txt","tsv"];
                    const sorted = Array.from(uploadFiles)
                      .filter((f) => validExts.includes(f.name.toLowerCase().split(".").pop()))
                      .sort((a, b) => a.name.localeCompare(b.name));
                    const skipped = uploadFiles.length - sorted.length;
                    return (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-44 overflow-y-auto">
                        <p className="text-xs font-semibold text-gray-500 mb-2">
                          File → Set mapping ({sorted.length} valid file{sorted.length !== 1 ? "s" : ""}
                          {skipped > 0 ? `, ${skipped} skipped` : ""}):
                        </p>
                        {sorted.map((f, i) => (
                          <div key={i} className="text-xs text-gray-700 flex items-center gap-2 py-0.5">
                            <span className="bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded text-xs min-w-[42px] text-center">
                              Set{i + 1}
                            </span>
                            <span className="text-blue-500">📄</span>
                            <span className="truncate">{f.name}</span>
                          </div>
                        ))}
                        {skipped > 0 && (
                          <p className="text-xs text-orange-500 mt-1">⚠️ {skipped} file(s) skipped (unsupported format)</p>
                        )}
                      </div>
                    );
                  })()}

                  {uploadMsg && (
                    <div className={"mt-3 p-3 rounded-lg text-sm font-medium " +
                      (uploadMsg.includes("✅") ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200")}>
                      {uploadMsg}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── DATA TABLE ────────────────────────────────────── */}
          {activeTab === "table" && (
            <div className="bg-white rounded-xl shadow overflow-x-auto">
              <div className="flex items-center justify-between px-5 py-4 border-b flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-gray-700">{currentSetName} — DC-DC Test Data</h3>
                  {uploadDateForSet && <p className="text-xs text-green-600 mt-0.5">📅 Data uploaded: {uploadDateForSet}</p>}
                </div>
                <button onClick={handleSave} disabled={saving}
                  className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 transition text-sm font-semibold disabled:opacity-50">
                  {saving ? "Saving..." : "💾 Save Data"}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[900px]">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold border-r bg-blue-900 text-white">Test Point</th>
                      {SENSOR_COLUMNS.map((col) => (
                        <th key={col.key} className="px-4 py-3 text-center font-semibold border-r">{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {editReadings.map((row, rowIdx) => (
                      <tr key={rowIdx} className="border-b hover:bg-gray-50 transition">
                        <td className="px-4 py-2 font-bold text-blue-900 border-r bg-blue-50 text-center">{row.testPoint}</td>
                        {SENSOR_COLUMNS.map((col) => (
                          <td key={col.key} className="px-2 py-1 border-r text-center">
                            <input type="number" step="any"
                              value={row[col.key] !== null && row[col.key] !== undefined ? row[col.key] : ""}
                              onChange={(e) => handleCellChange(rowIdx, col.key, e.target.value)}
                              className="w-full text-center border-0 bg-transparent outline-none focus:bg-blue-50 rounded p-1 text-sm"
                              placeholder="—" />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {editReadings.length === 0 && (
                <p className="text-gray-400 text-sm p-6">No rows yet. Import a folder or add a set.</p>
              )}
            </div>
          )}

          {/* ── QUICK GRAPH TABS ──────────────────────────────── */}
          {currentQuickGraph && (
            <div className="space-y-4">
              <p className="text-sm text-gray-500 mb-2">
                Showing: <strong>{currentSetName}</strong> &nbsp;|&nbsp;
                {editReadings.length} data rows
              </p>
              <div className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Highlight Y Value</label>
                  <input type="number" step="any" placeholder="e.g. 12.0" value={highlightValue}
                    onChange={(e) => setHighlightValue(e.target.value)}
                    className="border p-2 rounded-lg text-sm w-32 focus:ring-2 focus:ring-blue-900 outline-none" />
                </div>
                {highlightValue !== "" && (
                  <button onClick={() => setHighlightValue("")} className="text-xs text-gray-400 hover:text-red-500 mb-2">✕ Clear</button>
                )}
              </div>
              <SensorGraph graphDef={currentQuickGraph} chartData={chartData} highlightValue={highlightValue} />
            </div>
          )}


        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">⚠️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete this DC-DC?</h3>
              <p className="text-gray-500 text-sm">
                <strong>{dcdc.serialNumber}</strong> and all its test sets will be permanently deleted. This cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowDeleteModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm">
                Cancel
              </button>
              <button onClick={handleDeleteDCDC} disabled={deleting}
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

export default DCDCDetail;
