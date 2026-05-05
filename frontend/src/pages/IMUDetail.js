// ============================================================
// src/pages/IMUDetail.js — IMU DETAIL PAGE
// Mirrors DCDCDetail exactly:
//   - Sets with tabs
//   - Folder upload (each file → one set)
//   - Editable data table (IMU columns)
//   - Quick graphs (Accel, Gyro, Mag)
//   - Custom axis graph
//   - Neural network placeholder
//   - Delete IMU with confirmation modal
//   - Download PDF (graph images, not tables)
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

// ─── IMU SENSOR COLUMNS ───────────────────────────────────────
const SENSOR_COLUMNS = [
  { key: "accelX",   label: "AX (m/s²)"  },
  { key: "accelY",   label: "AY (m/s²)"  },
  { key: "accelZ",   label: "AZ (m/s²)"  },
  { key: "gyroX",    label: "GX (°/s)"   },
  { key: "gyroY",    label: "GY (°/s)"   },
  { key: "gyroZ",    label: "GZ (°/s)"   },
  { key: "magX",     label: "MX (µT)"    },
  { key: "magY",     label: "MY (µT)"    },
  { key: "magZ",     label: "MZ (µT)"    },
  { key: "errCount", label: "ERR_CNT"    }
];

const AXIS_OPTIONS = SENSOR_COLUMNS.slice(0, 6).map((c, i) => ({
  no: i + 1,
  key: c.key,
  label: c.label
}));

const AXIS_COLORS = ["#6366f1","#ef4444","#f97316","#14b8a6","#8b5cf6","#eab308"];

// ─── QUICK GRAPH DEFINITIONS ──────────────────────────────────
const QUICK_GRAPHS = [
  {
    key:   "accel",
    label: "📈 Accel",
    title: "Accelerometer — AX, AY, AZ vs Test Point",
    lines: [
      { dataKey: "accelX", name: "AX (m/s²)", color: "#6366f1" },
      { dataKey: "accelY", name: "AY (m/s²)", color: "#8b5cf6" },
      { dataKey: "accelZ", name: "AZ (m/s²)", color: "#a855f7" }
    ]
  },
  {
    key:   "gyro",
    label: "📈 Gyro",
    title: "Gyroscope — GX, GY, GZ vs Test Point",
    lines: [
      { dataKey: "gyroX", name: "GX (°/s)", color: "#ef4444" },
      { dataKey: "gyroY", name: "GY (°/s)", color: "#f97316" },
      { dataKey: "gyroZ", name: "GZ (°/s)", color: "#eab308" }
    ]
  },
  {
    key:   "mag",
    label: "🧲 Mag",
    title: "Magnetometer — MX, MY, MZ vs Test Point",
    lines: [
      { dataKey: "magX", name: "MX (µT)", color: "#14b8a6" },
      { dataKey: "magY", name: "MY (µT)", color: "#0891b2" },
      { dataKey: "magZ", name: "MZ (µT)", color: "#0e7490" }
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

// ─── Custom Axis Graph Component ──────────────────────────────
// eslint-disable-next-line no-unused-vars
function CustomAxisGraph({ chartData, axisConfigs, highlightValue, filterAxis }) {
  if (!chartData || chartData.length === 0) {
    return <p className="text-gray-400 text-sm mt-4">No data available. Import or enter data first.</p>;
  }
  const hvNum = parseFloat(highlightValue);
  const highlightedTPs = new Set();
  if (!isNaN(hvNum) && filterAxis) {
    chartData.forEach((row) => {
      const v = row[filterAxis];
      if (v !== undefined && Math.abs(v - hvNum) < 0.001) highlightedTPs.add(row.testPoint);
    });
  }
  const xAxisConfig  = axisConfigs.find((a) => a.role === "X");
  const yAxisConfigs = axisConfigs.filter((a) => a.role === "Y");
  const xKey = xAxisConfig ? xAxisConfig.key : "testPoint";

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">Custom Axis Graph</h3>
      <p className="text-sm text-gray-400 mb-4">
        X = <strong>{xAxisConfig ? xAxisConfig.label : "Test Point"}</strong> &nbsp;|&nbsp;
        Y = <strong>{yAxisConfigs.map((a) => a.label).join(", ") || "—"}</strong>
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey={xKey} label={{ value: xAxisConfig ? xAxisConfig.label : "Test Point", position: "insideBottom", offset: -15 }} tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [value !== undefined ? value.toFixed(4) : "—", name]}
            labelFormatter={(label) => (xAxisConfig ? xAxisConfig.label : "Test Point") + ": " + label}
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
                const isHL = filterAxis && !isNaN(hvNum) && highlightedTPs.has(payload.testPoint);
                return <circle key={cx} cx={cx} cy={cy} r={isHL ? 7 : 4}
                  fill={isHL ? "#f43f5e" : AXIS_COLORS[i % AXIS_COLORS.length]}
                  stroke={isHL ? "#fff" : "none"} strokeWidth={2} />;
              }}
              activeDot={{ r: 6 }} connectNulls={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      {highlightedTPs.size > 0 && (
        <p className="text-xs text-rose-600 mt-2 font-medium">
          🔴 {highlightedTPs.size} point(s) match value {highlightValue} on {filterAxis ? SENSOR_COLUMNS.find((c) => c.key === filterAxis)?.label : "—"}
        </p>
      )}
    </div>
  );
}

// ─── Graph image capture helper ───────────────────────────────
function captureGraphSVG(chartData, graphDef) {
  return new Promise((resolve) => {
    if (!chartData || chartData.length === 0) { resolve(null); return; }
    const allValues = graphDef.lines.flatMap(l => chartData.map(d => d[l.dataKey]).filter(v => v != null));
    const minV = allValues.length ? Math.min(...allValues) : 0;
    const maxV = allValues.length ? Math.max(...allValues) : 1;
    const range = maxV - minV || 1;
    const W = 640, H = 220, padL = 55, padB = 35, padT = 30, padR = 20;
    const iW = W - padL - padR, iH = H - padT - padB;
    const n = chartData.length;
    const toX = (i) => padL + (n <= 1 ? iW / 2 : (i / (n - 1)) * iW);
    const toY = (v) => padT + iH - ((v - minV) / range) * iH;

    let paths = "", legend = "";
    graphDef.lines.forEach((line, li) => {
      const validPts = chartData.map((d, i) => d[line.dataKey] != null ? [toX(i), toY(d[line.dataKey])] : null).filter(Boolean);
      if (validPts.length > 1) {
        paths += `<polyline points="${validPts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${line.color}" stroke-width="2"/>`;
        validPts.forEach(([cx, cy]) => { paths += `<circle cx="${cx}" cy="${cy}" r="3" fill="${line.color}"/>`; });
      }
      legend += `<rect x="${padL + li * 150}" y="${H + 4}" width="12" height="12" fill="${line.color}"/>
                 <text x="${padL + li * 150 + 16}" y="${H + 14}" font-size="11" fill="#555">${line.name}</text>`;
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
      xLabels += `<text x="${toX(i)}" y="${padT + iH + 18}" font-size="10" text-anchor="middle" fill="#666">${chartData[i].testPoint ?? i}</text>`;
    }

    const totalH = H + 30;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${totalH}">
      <rect width="${W}" height="${totalH}" fill="white"/>
      ${yGrid}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + iH}" stroke="#bbb" stroke-width="1"/>
      <line x1="${padL}" y1="${padT + iH}" x2="${padL + iW}" y2="${padT + iH}" stroke="#bbb" stroke-width="1"/>
      ${paths}${yLabels}${xLabels}${legend}
    </svg>`;

    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = totalH;
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, totalH);
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
  });
}

// ─── MAIN COMPONENT ───────────────────────────────────────────
function IMUDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [imu,           setImu]           = useState(null);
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
  // eslint-disable-next-line no-unused-vars
  const [axisConfigs, setAxisConfigs] = useState(
    AXIS_OPTIONS.map((a) => ({ ...a, role: null }))
  );

  const isAdmin = getRoleFromToken() === "Admin";

  const fetchIMU = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/imu/${id}`);
      setImu(res.data);
      if (res.data.sets && res.data.sets.length > 0) {
        setEditReadings(res.data.sets[0].readings || []);
      }
    } catch (err) {
      setMsg("❌ Failed to load IMU data.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIMU();
    api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
  }, [fetchIMU]);

  useEffect(() => {
    if (imu && imu.sets && imu.sets[activeSet]) {
      setEditReadings(imu.sets[activeSet].readings || []);
    }
  }, [activeSet, imu]);

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  const handleModuleClick = (mod) => {
    if (mod === "imu")  { navigate("/imu"); return; }
    if (mod === "ins")  { navigate("/ins"); return; }
    if (mod === "dcdc") { navigate("/dcdc"); return; }
    if (mod === "calibration") { navigate("/calibration"); return; }
    if (mod === "approvals") { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  const currentSetName    = imu?.sets?.[activeSet]?.setName || "Set1";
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
      await api.put(`/api/imu/${id}/data`, {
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
      const res = await api.post(`/api/imu/${id}/addset`);
      setImu(res.data.imu);
      setActiveSet(res.data.imu.sets.length - 1);
      setMsg(`✅ ${res.data.message}`);
      setTimeout(() => setMsg(""), 3000);
    } catch (err) {
      setMsg("❌ Failed to add set.");
    } finally {
      setAddingSet(false);
    }
  };

  // ── DELETE IMU ────────────────────────────────────────────
  const handleDeleteIMU = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/imu/${id}`);
      navigate("/imu");
    } catch (err) {
      setMsg("❌ Failed to delete IMU.");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  // ── DOWNLOAD PDF with GRAPHS ──────────────────────────────
  const handleDownloadPDF = async () => {
    if (!imu) return;
    setPdfGenerating(true);
    try {
      const sets = imu.sets || [];
      let graphSections = "";
      for (const set of sets) {
        const cData = buildChartData(set.readings || []);
        // Build table HTML
        const tableHeaders = ["Test Point", ...SENSOR_COLUMNS.map(c => c.label)].map(h => `<th style="border:1px solid #ddd;padding:6px 10px;background:#1e3a5f;color:white;font-size:11px;white-space:nowrap">${h}</th>`).join("");
        const tableRows = (set.readings || []).map(r =>
          `<tr>${["testPoint", ...SENSOR_COLUMNS.map(c=>c.key)].map(k => `<td style="border:1px solid #ddd;padding:5px 10px;font-size:11px;text-align:center">${r[k] !== null && r[k] !== undefined ? r[k] : "—"}</td>`).join("")}</tr>`
        ).join("");
        const tableHTML = `<div style="overflow-x:auto;margin-bottom:20px"><table style="border-collapse:collapse;width:100%;min-width:700px"><thead><tr>${tableHeaders}</tr></thead><tbody>${tableRows}</tbody></table></div>`;
        // Build graphs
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
      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${imu.serialNumber} — IMU Report</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#222}h1,h2{color:#1e3a5f}hr{border-color:#1e3a5f}@media print{body{margin:16px}}</style></head><body><h1>IMU Report: ${imu.serialNumber}</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;font-size:13px"><p><strong>Sensor Model:</strong> ${imu.sensorModel || "—"}</p><p><strong>Manufacturer:</strong> ${imu.manufacturerName || "—"}</p><p><strong>Part No.:</strong> ${imu.partNo || "—"}</p><p><strong>Order No.:</strong> ${imu.orderNo || "—"}</p><p><strong>Created:</strong> ${new Date(imu.createdAt).toLocaleDateString("en-IN")}</p></div><hr/>${graphSections}</body></html>`;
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

      const res = await api.post(`/api/imu-upload/imu/${id}/folder`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setImu(res.data.imu);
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

      if (res.data.imu.sets && res.data.imu.sets[activeSet]) {
        setEditReadings(res.data.imu.sets[activeSet].readings || []);
      }
    } catch (err) {
      setUploadMsg("❌ Upload failed: " + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  // ── CUSTOM GRAPH AXIS CYCLE ───────────────────────────────
  // eslint-disable-next-line no-unused-vars
  const cycleAxisRole = (no) => {
    setAxisConfigs((prev) => {
      const updated = prev.map((a) => {
        if (a.no !== no) return a;
        const next = a.role === null ? "X" : a.role === "X" ? "Y" : null;
        return { ...a, role: next };
      });
      const xCount = updated.filter((a) => a.role === "X").length;
      if (xCount > 1) {
        let replaced = false;
        return updated.map((a) => {
          if (a.role === "X" && a.no !== no && !replaced) { replaced = true; return { ...a, role: null }; }
          return a;
        });
      }
      return updated;
    });
  };

  // ─── LOADING ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin}
            sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="text-5xl animate-spin mb-4">📡</div>
              <p className="text-gray-500 font-medium">Loading IMU data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!imu) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin}
            sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <div className="flex-1 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <p className="text-red-500 text-lg font-semibold">IMU unit not found.</p>
              <button onClick={() => navigate("/imu")} className="mt-4 bg-blue-900 text-white px-5 py-2 rounded-lg text-sm">
                ← Back to IMU List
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
        <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin}
          sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0">

          {/* BACK + HEADER */}
          <button onClick={() => navigate("/imu")} className="text-blue-900 text-sm mb-4 hover:underline flex items-center gap-1">
            ← Back to IMU List
          </button>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900 flex items-center gap-2">
                <span>📡</span> {imu.serialNumber}
              </h2>
              <p className="text-gray-500 text-sm mt-1">IMU Unit Details</p>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Sensor Model</p>
              <p className="font-bold text-gray-800">{imu.sensorModel || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Manufacturer</p>
              <p className="font-bold text-gray-800">{imu.manufacturerName || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Part No.</p>
              <p className="font-bold text-gray-800">{imu.partNo || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Order No.</p>
              <p className="font-bold text-gray-800">{imu.orderNo || "—"}</p>
            </div>

          </div>

        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">⚠️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete this IMU?</h3>
              <p className="text-gray-500 text-sm">
                <strong>{imu.serialNumber}</strong> and all its test sets will be permanently deleted. This cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowDeleteModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm">
                Cancel
              </button>
              <button onClick={handleDeleteIMU} disabled={deleting}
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

export default IMUDetail;
