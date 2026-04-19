// ============================================================
// src/pages/INSDetail.js — INS DETAIL PAGE
// UPDATED:
//   - Upload FOLDER (multiple files) replaces single file upload
//   - Download PDF button for the full INS report
//   - Delete INS button (with confirmation modal)
//   - Fully responsive layout
//   - [NEW] Calibration set date display after upload
//   - [NEW] Custom axis selector graph (1–6 axes, X/Y mapping)
//   - [NEW] Value picker / filter (highlight specific axis values)
//   - [NEW] Neural Network placeholder section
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

// ─── SENSOR COLUMNS ───────────────────────────────────────────
const SENSOR_COLUMNS = [
  { key: "gyroX",    label: "GX"      },
  { key: "gyroY",    label: "GY"      },
  { key: "gyroZ",    label: "GZ"      },
  { key: "accX",     label: "AX"      },
  { key: "accY",     label: "AY"      },
  { key: "accZ",     label: "AZ"      },
  { key: "temp",     label: "GT"      },
  { key: "accTemp",  label: "AT"      },
  { key: "errCount", label: "ERR_CNT" }
];

// All axis options for the custom graph (index 1–6 = first 6 sensor cols)
const AXIS_OPTIONS = SENSOR_COLUMNS.slice(0, 6).map((c, i) => ({
  no: i + 1,
  key: c.key,
  label: c.label
}));

const AXIS_COLORS = ["#6366f1","#ef4444","#f97316","#14b8a6","#8b5cf6","#eab308"];

// ─── GRAPH DEFINITIONS (hardcoded quick graphs) ───────────────
const QUICK_GRAPHS = [
  {
    key:   "gyro",
    label: "📈 Gyro",
    title: "Gyroscope — GX, GY, GZ vs Rate",
    lines: [
      { dataKey: "gyroX", name: "GX", color: "#6366f1" },
      { dataKey: "gyroY", name: "GY", color: "#8b5cf6" },
      { dataKey: "gyroZ", name: "GZ", color: "#a855f7" }
    ]
  },
  {
    key:   "accel",
    label: "📈 Accel",
    title: "Accelerometer — AX, AY, AZ vs Rate",
    lines: [
      { dataKey: "accX", name: "AX", color: "#ef4444" },
      { dataKey: "accY", name: "AY", color: "#f97316" },
      { dataKey: "accZ", name: "AZ", color: "#eab308" }
    ]
  },
  {
    key:   "temp",
    label: "🌡️ Temp",
    title: "Temperature — GT, AT vs Rate",
    lines: [
      { dataKey: "temp",    name: "GT", color: "#14b8a6" },
      { dataKey: "accTemp", name: "AT", color: "#005f73" }
    ]
  }
];

function buildChartData(readings) {
  return readings.map((row) => {
    const point = { rate: row.rate };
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
      <p className="text-sm text-gray-400 mb-4">X-axis = Rate (°) &nbsp;|&nbsp; Y-axis = Sensor value</p>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="rate" label={{ value: "Rate (°)", position: "insideBottom", offset: -15 }} tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [value !== undefined ? value.toFixed(4) : "—", name]}
            labelFormatter={(label) => "Rate: " + label + "°"}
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

// ─── Custom Axis Graph Component ──────────────────────────────
// eslint-disable-next-line no-unused-vars
function CustomAxisGraph({ chartData, axisConfigs, highlightValue, filterAxis }) {
  if (!chartData || chartData.length === 0) {
    return <p className="text-gray-400 text-sm mt-4">No data available. Import or enter data first.</p>;
  }

  // Determine highlighted rows
  const hvNum = parseFloat(highlightValue);
  const highlightedRates = new Set();
  if (!isNaN(hvNum) && filterAxis) {
    chartData.forEach((row) => {
      const v = row[filterAxis];
      if (v !== undefined && Math.abs(v - hvNum) < 0.001) highlightedRates.add(row.rate);
    });
  }

  const xAxisConfig = axisConfigs.find((a) => a.role === "X");
  const yAxisConfigs = axisConfigs.filter((a) => a.role === "Y");

  const xKey = xAxisConfig ? xAxisConfig.key : "rate";

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">Custom Axis Graph</h3>
      <p className="text-sm text-gray-400 mb-4">
        X = <strong>{xAxisConfig ? xAxisConfig.label : "Rate"}</strong> &nbsp;|&nbsp;
        Y = <strong>{yAxisConfigs.map((a) => a.label).join(", ") || "—"}</strong>
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey={xKey} label={{ value: xAxisConfig ? xAxisConfig.label : "Rate (°)", position: "insideBottom", offset: -15 }} tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [value !== undefined ? value.toFixed(4) : "—", name]}
            labelFormatter={(label) => (xAxisConfig ? xAxisConfig.label : "Rate") + ": " + label}
          />
          <Legend verticalAlign="top" height={36} />
          {!isNaN(hvNum) && highlightValue !== "" && (
            <ReferenceLine y={hvNum} stroke="#f43f5e" strokeDasharray="5 5"
              label={{ value: `= ${highlightValue}`, fill: "#f43f5e", fontSize: 11 }} />
          )}
          {yAxisConfigs.map((a, i) => (
            <Line key={a.key} type="monotone" dataKey={a.key} name={a.label}
              stroke={AXIS_COLORS[i % AXIS_COLORS.length]} strokeWidth={2}
              dot={({ cx, cy, payload }) => {
                const isHL = filterAxis && !isNaN(hvNum) && highlightedRates.has(payload.rate);
                return <circle key={cx} cx={cx} cy={cy} r={isHL ? 7 : 4}
                  fill={isHL ? "#f43f5e" : AXIS_COLORS[i % AXIS_COLORS.length]}
                  stroke={isHL ? "#fff" : "none"} strokeWidth={2} />;
              }}
              activeDot={{ r: 6 }} connectNulls={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      {highlightedRates.size > 0 && (
        <p className="text-xs text-rose-600 mt-2 font-medium">
          🔴 {highlightedRates.size} point(s) match value {highlightValue} on {filterAxis ? SENSOR_COLUMNS.find((c) => c.key === filterAxis)?.label : "—"}
        </p>
      )}
    </div>
  );
}


// ─── MAIN COMPONENT ───────────────────────────────────────────
function INSDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [ins,          setIns]          = useState(null);
  const [activeSet,    setActiveSet]    = useState(0);
  const [editReadings, setEditReadings] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [addingSet,    setAddingSet]    = useState(false);
  const [msg,          setMsg]          = useState("");
  const [activeTab,    setActiveTab]    = useState("table");
  const [user,         setUser]         = useState(null);

  // ── FOLDER UPLOAD STATE ────────────────────────────────────
  const [uploadFiles,     setUploadFiles]     = useState([]);
  const [uploading,       setUploading]       = useState(false);
  const [uploadMsg,       setUploadMsg]       = useState("");
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [setUploadDates,  setSetUploadDates]  = useState({}); // setName → date string
  const folderInputRef = useRef(null);

  // ── CHART DATA ─────────────────────────────────────────────
  const [chartData, setChartData] = useState([]);

  // ── DELETE INS STATE ───────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting,        setDeleting]        = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // eslint-disable-next-line no-unused-vars
  const [pdfGenerating, setPdfGenerating] = useState(false);

  // ── PDF DOWNLOAD STATE ─────────────────────────────────────
  const [pdfLoading, setPdfLoading] = useState(false);

  // ── CUSTOM GRAPH STATE ─────────────────────────────────────
  // axisConfigs: [{ no, key, label, role: "X"|"Y"|null }]
  // eslint-disable-next-line no-unused-vars
  const [axisConfigs, setAxisConfigs] = useState(
    AXIS_OPTIONS.map((a) => ({ ...a, role: null }))
  );
  // Value picker / filter
  const [highlightValue, setHighlightValue] = useState("");
  // eslint-disable-next-line no-unused-vars
  const [filterAxis, setFilterAxis] = useState("");

  const isAdmin = getRoleFromToken() === "Admin";

  // ── FETCH ──────────────────────────────────────────────────
  const fetchINS = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/ins/${id}`);
      setIns(res.data);
      return res.data;
    } catch (err) {
      setMsg("Failed to load INS data");
      return null;
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchINS();
    api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
  }, [fetchINS]);

  useEffect(() => {
    if (ins && ins.sets[activeSet]) {
      setEditReadings(JSON.parse(JSON.stringify(ins.sets[activeSet].readings)));
    }
  }, [ins, activeSet]);

  useEffect(() => {
    setChartData(buildChartData(editReadings));
  }, [editReadings]);

  const currentQuickGraph = QUICK_GRAPHS.find((g) => g.key === activeTab);

  // ── MANUAL CELL EDIT ───────────────────────────────────────
  const handleCellChange = (rowIndex, field, value) => {
    const updated = [...editReadings];
    updated[rowIndex][field] = value === "" ? null : parseFloat(value);
    setEditReadings(updated);
  };

  // ── SAVE ───────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    setMsg("");
    try {
      await api.put(`/api/ins/${id}/data`, {
        setName:  ins.sets[activeSet].setName,
        readings: editReadings
      });
      setMsg("✅ Data saved successfully!");
      fetchINS();
    } catch (err) {
      setMsg("❌ Failed to save data");
    } finally {
      setSaving(false);
    }
  };

  // ── ADD SET ────────────────────────────────────────────────
  const handleAddSet = async () => {
    setAddingSet(true);
    try {
      await api.post(`/api/ins/${id}/addset`);
      const freshIns = await fetchINS();
      if (freshIns) setActiveSet(freshIns.sets.length - 1);
    } catch (err) {
      setMsg("❌ Failed to add set");
    } finally {
      setAddingSet(false);
    }
  };

  // ── FOLDER UPLOAD ──────────────────────────────────────────
  const handleFolderSelect = (e) => {
    const files = Array.from(e.target.files || []);
    setUploadFiles(files);
    setUploadMsg("");
  };

  const handleFolderUpload = async () => {
    if (!uploadFiles.length) {
      setUploadMsg("❌ Please select a folder or files first.");
      return;
    }

    // Filter valid files client-side before sending
    const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
    const validFiles = Array.from(uploadFiles)
      .filter((f) => validExts.includes(f.name.toLowerCase().split(".").pop()))
      .sort((a, b) => a.name.localeCompare(b.name)); // sort alphabetically so Set1=first file

    if (validFiles.length === 0) {
      setUploadMsg("❌ No valid data files found (PDF, DOCX, TXT, TSV).");
      return;
    }

    setUploading(true);
    setUploadMsg("");

    try {
      // Send ALL files in one request — backend creates/fills one set per file
      const formData = new FormData();
      validFiles.forEach((f) => formData.append("files", f));

      const res = await api.post(
        `/api/upload/ins/${id}/folder`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      const { imported, failed, totalSets } = res.data;
      const now = new Date().toLocaleString("en-IN");

      // Mark upload date for every successfully imported set
      const newDates = {};
      imported.forEach(({ setName }) => { newDates[setName] = now; });
      setSetUploadDates((prev) => ({ ...prev, ...newDates }));

      // Build result message
      let msg = `✅ Imported ${imported.length} file(s) → ${imported.length} set(s) created/updated.`;
      if (failed.length > 0) {
        msg += ` ⚠️ ${failed.length} file(s) failed: ${failed.map((f) => f.fileName).join(", ")}`;
      }
      msg += ` (Total sets: ${totalSets})`;
      setUploadMsg(msg);

      // Refresh INS and jump to Set1 of the imported batch
      const freshIns = await fetchINS();
      if (freshIns && imported.length > 0) {
        // Find the index of the first imported set
        const firstSetIdx = freshIns.sets.findIndex((s) => s.setName === imported[0].setName);
        if (firstSetIdx !== -1) setActiveSet(firstSetIdx);
      }
    } catch (err) {
      const errMsg = err?.response?.data?.message || err.message || "Unknown error";
      setUploadMsg(`❌ Upload failed: ${errMsg}`);
    }

    setUploadFiles([]);
    if (folderInputRef.current) folderInputRef.current.value = "";
    setUploading(false);
  };

  // ── DELETE INS ─────────────────────────────────────────────
  const handleDeleteINS = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/ins/${id}`);
      navigate("/ins");
    } catch (err) {
      setMsg("❌ Failed to delete INS");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  // ── DOWNLOAD PDF (GRAPHS) ─────────────────────────────────
  const captureInsSVG = (chartData2, graphDef) => {
    return new Promise((resolve) => {
      if (!chartData2 || chartData2.length === 0) { resolve(null); return; }
      const allValues = graphDef.lines.flatMap(l => chartData2.map(d => d[l.dataKey]).filter(v => v != null));
      const minV = allValues.length ? Math.min(...allValues) : 0;
      const maxV = allValues.length ? Math.max(...allValues) : 1;
      const range = maxV - minV || 1;
      const W=640,H=220,padL=55,padB=35,padT=30,padR=20,iW=W-padL-padR,iH=H-padT-padB,n=chartData2.length;
      const toX=(i)=>padL+(n<=1?iW/2:(i/(n-1))*iW);
      const toY=(v)=>padT+iH-((v-minV)/range)*iH;
      let paths="",legend="";
      graphDef.lines.forEach((line,li)=>{
        const pts=chartData2.map((d,i)=>d[line.dataKey]!=null?[toX(i),toY(d[line.dataKey])]:null).filter(Boolean);
        if(pts.length>1){paths+=`<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="${line.color}" stroke-width="2"/>`;pts.forEach(([cx,cy])=>{paths+=`<circle cx="${cx}" cy="${cy}" r="3" fill="${line.color}"/>`;});}
        legend+=`<rect x="${padL+li*150}" y="${H+4}" width="12" height="12" fill="${line.color}"/><text x="${padL+li*150+16}" y="${H+14}" font-size="11" fill="#555">${line.name}</text>`;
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

  const handleDownloadPDF = async () => {
    if (!ins) return;
    setPdfLoading(true);
    try {
      const sets = ins.sets || [];
      let graphSections = "";
      for (const set of sets) {
        const cData = buildChartData(set.readings || []);
        // Build table HTML
        const allCols = [{ key: "rate", label: "Rate (°)" }, ...SENSOR_COLUMNS];
        const tableHeaders = allCols.map(c => `<th style="border:1px solid #ddd;padding:6px 10px;background:#1e3a5f;color:white;font-size:11px;white-space:nowrap">${c.label}</th>`).join("");
        const tableRows = (set.readings || []).map(r =>
          `<tr>${allCols.map(c => `<td style="border:1px solid #ddd;padding:5px 10px;font-size:11px;text-align:center">${r[c.key] !== null && r[c.key] !== undefined ? r[c.key] : "—"}</td>`).join("")}</tr>`
        ).join("");
        const tableHTML = `<div style="overflow-x:auto;margin-bottom:20px"><table style="border-collapse:collapse;width:100%;min-width:700px"><thead><tr>${tableHeaders}</tr></thead><tbody>${tableRows}</tbody></table></div>`;
        // Build graphs
        let graphImgs = "";
        for (const gDef of QUICK_GRAPHS) {
          const imgData = await captureInsSVG(cData, gDef);
          if (imgData) {
            graphImgs += `<div style="margin-bottom:18px"><h4 style="color:#1e3a5f;margin-bottom:6px;font-size:13px">${gDef.title}</h4><img src="${imgData}" style="width:100%;max-width:640px;border:1px solid #e5e7eb;border-radius:6px"/></div>`;
          } else {
            graphImgs += `<p style="color:#888;font-size:12px;margin-bottom:10px">📊 ${gDef.title} — No data available</p>`;
          }
        }
        graphSections += `<div style="margin-top:28px;page-break-inside:avoid"><h3 style="color:#1e3a5f;border-bottom:2px solid #1e3a5f;padding-bottom:4px">${set.setName}</h3><p style="font-size:12px;color:#555;margin-bottom:12px">${(set.readings||[]).length} test point(s)</p>${tableHTML}${graphImgs}</div>`;
      }
      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${ins.serialNumber} — INS Report</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#222}h1{color:#1e3a5f}@media print{body{margin:16px}}</style></head><body><h1>INS Report: ${ins.serialNumber}</h1><div style="font-size:13px;margin-bottom:16px"><p><strong>INS Model:</strong> ${ins.insModel||"—"}</p><p><strong>Part No.:</strong> ${ins.partNo||"—"}</p><p><strong>Scenario:</strong> ${ins.scenario||"Not specified"}</p><p><strong>Created:</strong> ${new Date(ins.createdAt).toLocaleDateString("en-IN")}</p></div><hr style="border-color:#1e3a5f"/>${graphSections}</body></html>`;
      const win = window.open("", "_blank");
      if (!win) { alert("Popup blocked. Please allow popups for PDF download."); return; }
      win.document.write(html); win.document.close(); win.focus();
      setTimeout(() => { win.print(); }, 800);
    } catch (err) {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setPdfLoading(false);
    }
  };

  // ── CUSTOM GRAPH: axis role toggle ─────────────────────────
  // eslint-disable-next-line no-unused-vars
  const cycleAxisRole = (no) => {
    setAxisConfigs((prev) => prev.map((a) => {
      if (a.no !== no) return a;
      const next = a.role === null ? "X" : a.role === "X" ? "Y" : null;
      return { ...a, role: next };
    }));
  };

  // ── NAVIGATION ─────────────────────────────────────────────
  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };
  const handleModuleClick = (mod) => {
    if (mod === "ins") return;
    if (mod === "dcdc") { navigate("/dcdc"); return; }
    if (mod === "imu")  { navigate("/imu"); return; }
    if (mod === "calibration") { navigate("/calibration"); return; }
    if (mod === "approvals") { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // ── LOADING / ERROR ────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center text-gray-400">
          <div className="text-5xl mb-4 animate-spin">⚙️</div>
          <p className="text-lg">Loading INS data...</p>
        </div>
      </div>
    );
  }
  if (!ins) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-500">INS not found</p>
      </div>
    );
  }

  const currentSetName = ins.sets[activeSet]?.setName;
  const uploadDateForSet = setUploadDates[currentSetName];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="ins" onModuleClick={handleModuleClick} isAdmin={isAdmin} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-auto">

          {/* PAGE HEADER */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
            <div>
              <button onClick={() => navigate("/ins")} className="text-blue-900 text-sm hover:underline mb-1 block">
                ← Back to INS List
              </button>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900">{ins.serialNumber}</h2>
              <p className="text-gray-500 text-sm mt-1">Scenario: {ins.scenario || "Not specified"}</p>
              {ins.dcdcConverter && <p className="text-gray-400 text-xs mt-0.5">DC-DC: {ins.dcdcConverter} &nbsp;|&nbsp; IMU: {ins.imu || "—"}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleDownloadPDF} disabled={pdfLoading}
                className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition text-sm font-semibold flex items-center gap-1 disabled:opacity-50">
                {pdfLoading ? "⏳" : "📄"} Download PDF
              </button>
              <button onClick={() => setShowDeleteModal(true)}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition text-sm font-semibold flex items-center gap-1">
                🗑️ Delete INS
              </button>
              <button onClick={handleAddSet} disabled={addingSet}
                className="bg-purple-700 text-white px-4 py-2 rounded-lg hover:bg-purple-800 transition text-sm font-semibold disabled:opacity-50">
                {addingSet ? "Adding..." : "+ Add Set"}
              </button>
            </div>
          </div>

          {/* SET TABS */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {ins.sets.map((set, index) => (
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
                  <h4 className="font-bold text-gray-800 mb-1">Import Calibration Folder</h4>
                  <p className="text-sm text-gray-500 mb-1">
                    Select a folder with your calibration files. <strong>Each file becomes its own Set</strong> — 5 files → Set1…Set5. Sets are auto-created as needed.
                  </p>
                  <p className="text-xs text-indigo-500 mb-4 font-medium">
                    📌 Files are assigned alphabetically: file_01 → Set1, file_02 → Set2, etc.
                  </p>

                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4 overflow-x-auto">
                    <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Expected column order in files:</p>
                    <p className="text-xs font-mono text-gray-600 bg-white border border-gray-200 rounded p-2">
                      Rate | GX | GY | GZ | AX | AY | AZ | GT | AT (optional) | ERR_CNT (optional)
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
                  <h3 className="font-bold text-gray-700">{currentSetName} — Sensor Data</h3>
                  {uploadDateForSet && <p className="text-xs text-green-600 mt-0.5">📅 Calibration uploaded: {uploadDateForSet}</p>}
                </div>
                <button onClick={handleSave} disabled={saving}
                  className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 transition text-sm font-semibold disabled:opacity-50">
                  {saving ? "Saving..." : "💾 Save Data"}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[700px]">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold border-r bg-blue-900 text-white">Rate (°)</th>
                      {SENSOR_COLUMNS.map((col) => (
                        <th key={col.key} className="px-4 py-3 text-center font-semibold border-r">{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {editReadings.map((row, rowIdx) => (
                      <tr key={rowIdx} className="border-b hover:bg-gray-50 transition">
                        <td className="px-4 py-2 font-bold text-blue-900 border-r bg-blue-50 text-center">{row.rate}°</td>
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
                {editReadings.length} data rows &nbsp;|&nbsp;
                Switch sets above to compare.
              </p>

              {/* Value filter for quick graphs */}
              <div className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Highlight Y Value</label>
                  <input type="number" step="any" placeholder="e.g. -85" value={highlightValue}
                    onChange={(e) => setHighlightValue(e.target.value)}
                    className="border p-2 rounded-lg text-sm w-32 focus:ring-2 focus:ring-blue-900 outline-none" />
                </div>
                {highlightValue !== "" && (
                  <button onClick={() => setHighlightValue("")}
                    className="text-xs text-gray-400 hover:text-red-500 mb-2">✕ Clear</button>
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
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete this INS?</h3>
              <p className="text-gray-500 text-sm">
                <strong>{ins.serialNumber}</strong> and all its calibration sets will be permanently deleted. This cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowDeleteModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm">
                Cancel
              </button>
              <button onClick={handleDeleteINS} disabled={deleting}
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

export default INSDetail;
