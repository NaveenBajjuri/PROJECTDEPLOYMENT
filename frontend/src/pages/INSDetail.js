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
import api               from "../api/api";
import { predictANN }   from "../api/mlApi";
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

  // ── IMPORT CALIBRATION SET STATE ──────────────────────────
  const [showImportSetPanel, setShowImportSetPanel] = useState(false);
  const [importSetFiles,     setImportSetFiles]     = useState([]);
  // Persisted: load from localStorage on mount
  const [importSetData,      setImportSetData]      = useState(() => {
    try { return JSON.parse(localStorage.getItem(`ins_setData_${id}`) || "[]"); } catch { return []; }
  });
  const [importSetMsg,       setImportSetMsg]       = useState("");
  const [annLoading,         setAnnLoading]         = useState(false);  // ANN computation in progress
  const [annError,           setAnnError]           = useState(null);   // ANN error message
  const importSetRef = useRef(null);
  // key = "groupIndex-fileIndex", value = true if expanded
  const [expandedFileKey,    setExpandedFileKey]    = useState(null);
  // Track which set names have been saved
  const [savedSets,          setSavedSets]          = useState(() => {
    try { return JSON.parse(localStorage.getItem(`ins_savedSets_${id}`) || "[]"); } catch { return []; }
  });

  // ── OUTPUT TAB STATE ───────────────────────────────────────
  // Persisted: load from localStorage on mount
  const [outputData, setOutputData] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`ins_outputData_${id}`) || "[]"); } catch { return []; }
  });
  const [activeOutputSet, setActiveOutputSet] = useState(0); // which set's output to show
  const [activeImportSet, setActiveImportSet] = useState(0); // which import set to display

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

  // ── PERSIST importSetData & outputData to localStorage ────
  useEffect(() => {
    try { localStorage.setItem(`ins_setData_${id}`, JSON.stringify(importSetData)); } catch {}
  }, [importSetData, id]);

  useEffect(() => {
    try { localStorage.setItem(`ins_outputData_${id}`, JSON.stringify(outputData)); } catch {}
  }, [outputData, id]);

  useEffect(() => {
    try { localStorage.setItem(`ins_savedSets_${id}`, JSON.stringify(savedSets)); } catch {}
  }, [savedSets, id]);

  const currentQuickGraph = QUICK_GRAPHS.find((g) => g.key === activeTab);

  // ── SAVE A SINGLE CALIBRATION SET ────────────────────────
  const handleSaveSet = async (setName) => {
    // Find the group data for this setName in importSetData
    const group = importSetData.find((g) => g.setName === setName);
    if (!group) {
      setImportSetMsg(`❌ No data found for set "${setName}".`);
      return;
    }

    // Convert file rows into sensor readings objects.
    // Each file contains rows like: [rate, col1, col2, ...]
    // We merge all files' rows by rate (keyed on rate value).
    const FILE_COLUMN_MAP = {
      gx: "gyroX", gy: "gyroY", gz: "gyroZ",
      ax: "accX",  ay: "accY",  az: "accZ",
    };

    // Build a map from rate → reading object
    const readingMap = {};
    group.files.forEach((fileData) => {
      const fileKey = fileData.fileName.toLowerCase().replace(/\.txt$/, "");
      const sensorKey = FILE_COLUMN_MAP[fileKey];
      fileData.rows.forEach((row) => {
        const rate = parseFloat(row[0]);
        if (isNaN(rate)) return;
        if (!readingMap[rate]) {
          readingMap[rate] = {
            rate,
            gyroX: null, gyroY: null, gyroZ: null,
            accX: null,  accY: null,  accZ: null,
            temp: null, accTemp: null, errCount: null,
          };
        }
        if (sensorKey) {
          // The sensor value for this file's sensor column (col index 1..N)
          // Average all sensor columns for this row if multiple exist
          const vals = row.slice(1).map(parseFloat).filter((v) => !isNaN(v));
          if (vals.length > 0) {
            readingMap[rate][sensorKey] = vals.reduce((s, v) => s + v, 0) / vals.length;
          }
        }
      });
    });

    const readings = Object.values(readingMap).sort((a, b) => a.rate - b.rate);

    if (readings.length === 0) {
      setImportSetMsg(`❌ No valid readings found in set "${setName}".`);
      return;
    }

    try {
      setImportSetMsg(`⏳ Saving set "${setName}" to database…`);
      await api.post(`/api/ins/${id}/saveset`, { setName, readings });
      setSavedSets((prev) => prev.includes(setName) ? prev : [...prev, setName]);
      setImportSetMsg(`✅ Set "${setName}" saved to database — now visible in Calibration module.`);
      // Refresh INS data so the new set appears in the main table
      await fetchINS();
      setTimeout(() => setImportSetMsg(""), 4000);
    } catch (err) {
      setImportSetMsg(`❌ Failed to save set "${setName}": ` + (err.response?.data?.message || err.message));
    }
  };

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

  // ── IMPORT CALIBRATION SET (local .txt files → preview tables, multi-set) ──
  const handleImportSetSelect = (e) => {
    const files = Array.from(e.target.files || []);
    setImportSetFiles(files);
    setImportSetData([]);
    setImportSetMsg("");
  };

  const parseSetFile = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result || "";
        const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
        if (lines.length === 0) { resolve({ fileName: file.name, headers: [], rows: [], relativePath: file.webkitRelativePath || file.name }); return; }
        // Support tab, comma, OR multiple spaces as delimiter
        const splitLine = (l) => {
          if (l.includes("\t")) return l.split("\t").map((c) => c.trim());
          if (l.includes(","))  return l.split(",").map((c) => c.trim());
          return l.trim().split(/\s+/);            // space-separated
        };
        const headers = splitLine(lines[0]);
        const rows = lines.slice(1).map((l) => splitLine(l));
        resolve({ fileName: file.name, headers, rows, relativePath: file.webkitRelativePath || file.name });
      };
      reader.onerror = () => resolve({ fileName: file.name, headers: [], rows: [], relativePath: file.webkitRelativePath || file.name });
      reader.readAsText(file);
    });
  };

  // ── RECOMPUTE: re-run ANN on already-imported importSetData ────────────────
  const handleRecompute = async () => {
    if (!importSetData || importSetData.length === 0) {
      setAnnError("No imported data to recompute. Please import calibration files first.");
      return;
    }

    setAnnLoading(true);
    setAnnError(null);

    // Reuse the same fileRowsToReadings logic inline (defined inside handleImportSet)
    const HEADER_TO_KEY_R = {
      gx: "gyroX", gy: "gyroY", gz: "gyroZ",
      ax: "accX",  ay: "accY",  az: "accZ",
      gt: "temp",  at: "accTemp",
      "gyro_x": "gyroX", "gyro_y": "gyroY", "gyro_z": "gyroZ",
      "acc_x":  "accX",  "acc_y":  "accY",  "acc_z":  "accZ",
    };
    const detectSingleAxisKeyR = (headers) => {
      const dataHeaders = headers.slice(1).map(h => h.toLowerCase().trim());
      if (!dataHeaders.length) return null;
      const unique = [...new Set(dataHeaders)];
      if (unique.length === 1) return HEADER_TO_KEY_R[unique[0]] || null;
      return null;
    };
    const detectMultiAxisMapR = (headers) => {
      const map = {};
      headers.forEach((h, idx) => {
        if (idx === 0) return;
        const key = HEADER_TO_KEY_R[h.toLowerCase().trim()];
        if (key && !(key in Object.values(map))) map[idx] = key;
      });
      return Object.keys(map).length > 1 ? map : null;
    };
    const avgValsR = (arr) => {
      const valid = arr.map(parseFloat).filter(v => !isNaN(v));
      return valid.length ? valid.reduce((s, v) => s + v, 0) / valid.length : null;
    };
    const fileRowsToReadingsR = (setFiles) => {
      const rateMap = new Map();
      const mergeEntry = (rate, key, value) => {
        if (value === null || value === undefined) return;
        if (!rateMap.has(rate)) rateMap.set(rate, { rate });
        rateMap.get(rate)[key] = value;
      };
      setFiles.forEach((fileData) => {
        const { headers, rows, fileName } = fileData;
        if (!rows || rows.length === 0) return;
        const singleAxisKey = detectSingleAxisKeyR(headers);
        const multiAxisMap  = !singleAxisKey ? detectMultiAxisMapR(headers) : null;
        if (multiAxisMap) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            Object.entries(multiAxisMap).forEach(([colIdx, key]) => {
              const v = parseFloat(row[colIdx]);
              if (!isNaN(v)) mergeEntry(rate, key, v);
            });
          });
          return;
        }
        if (singleAxisKey) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            const avg = avgValsR(row.slice(1));
            mergeEntry(rate, singleAxisKey, avg);
          });
          return;
        }
        const fname = (fileName || "").toLowerCase().replace(/\.txt$/, "").replace(/[^a-z0-9]/g, "_");
        let fnameKey = null;
        for (const [pattern, key] of Object.entries(HEADER_TO_KEY_R)) {
          if (fname === pattern || fname.startsWith(pattern + "_") || fname.endsWith("_" + pattern) || fname.includes("_" + pattern + "_")) {
            fnameKey = key; break;
          }
        }
        const axisKey = fnameKey || (headers[1] ? HEADER_TO_KEY_R[headers[1].toLowerCase().trim()] : null);
        if (axisKey) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            const dataVals = row.slice(1).map(parseFloat).filter(v => !isNaN(v));
            const avg = dataVals.length ? dataVals.reduce((s,v)=>s+v,0)/dataVals.length : null;
            mergeEntry(rate, axisKey, avg);
          });
        }
      });
      return Array.from(rateMap.values()).sort((a, b) => a.rate - b.rate);
    };

    try {
      const allComputedOutputs = await Promise.all(
        importSetData.map(async ({ setName, files }) => {
          const readings = fileRowsToReadingsR(files);
          try {
            const data = await predictANN(readings);
            return {
              setName,
              gyroBias:         data.gyroBias,
              accBias:          data.accBias,
              gyroMisalignment: data.gyroMisalignment,
              accMisalignment:  data.accMisalignment,
              method:           data.method,
              trainingLoss:     data.training_loss,
              epochsTrained:    data.epochs_trained,
              usedTemperature:  data.used_temperature,
            };
          } catch (err) {
            const errMsg = err?.message || "Unknown error";
            setAnnError(`ANN failed for set "${setName}": ${errMsg}`);
            return {
              setName,
              method: "ANN-PyTorch",
              gyroBias: { x: null, y: null, z: null },
              accBias:  { x: null, y: null, z: null },
              gyroMisalignment: [[0,0,0],[0,0,0],[0,0,0]],
              accMisalignment:  [[0,0,0],[0,0,0],[0,0,0]],
              error: errMsg,
            };
          }
        })
      );
      setOutputData(allComputedOutputs);
      setActiveOutputSet(0);
    } catch (err) {
      setAnnError("Recompute failed: " + (err.message || "Unknown error"));
    } finally {
      setAnnLoading(false);
    }
  };

  const handleImportSet = async () => {
    if (!importSetFiles.length) {
      setImportSetMsg("❌ Please select the set folder(s) or files first.");
      return;
    }
    const txtFiles = importSetFiles
      .filter((f) => f.name.toLowerCase().endsWith(".txt"))
      .sort((a, b) => {
        const pa = a.webkitRelativePath || a.name;
        const pb = b.webkitRelativePath || b.name;
        return pa.localeCompare(pb);
      });
    if (txtFiles.length === 0) {
      setImportSetMsg("❌ No .txt files found in the selection.");
      return;
    }
    setImportSetMsg("⏳ Parsing files…");
    const parsed = await Promise.all(txtFiles.map(parseSetFile));

    // ── GROUP FILES INTO SETS BY FOLDER ────────────────────────
    // Files with webkitRelativePath like "set1/gx.txt" → group by parent folder name.
    // Flat files (no folder structure) → all treated as one set named "Set".
    const setMap = new Map();
    parsed.forEach((fileData) => {
      const relPath = fileData.relativePath;
      const parts = relPath.split(/[/\\]/);
      const setLabel = parts.length >= 2 ? parts[parts.length - 2] : "Set";
      if (!setMap.has(setLabel)) setMap.set(setLabel, []);
      setMap.get(setLabel).push(fileData);
    });

    // Build sorted grouped structure: [{ setName, files: [...] }]
    const groupedSets = Array.from(setMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([setName, files]) => ({ setName, files }));

    // ── COMPUTE OUTPUT PER SET via PyTorch ANN (ML Service) ──────
    // Build one readings array per set from the parsed CSV/TSV rows,
    // then POST to the backend which forwards to the Python ANN service.
    setAnnLoading(true);
    setAnnError(null);

    // Helper: convert fileData rows → sensor readings objects
    // Temperature is optional — included only if the file has a temp column.
    // ── UNIVERSAL FILE → READINGS CONVERTER ──────────────────────
    // Supports THREE file formats detected automatically from headers:
    //
    // FORMAT A — All-in-one file  (headers: GX GY GZ AX AY AZ GT AT ERR_CNT)
    //   Each row has one reading per rate for ALL axes.
    //   e.g. gyro_rate_x.txt
    //
    // FORMAT B — Single-axis multi-run file  (headers: AX AX AX AX AX AX ...)
    //   Multiple repetitions of the same axis per row → averaged.
    //   e.g. ax.txt, ay.txt, az.txt, gx.txt, gy.txt, gz.txt
    //
    // FORMAT C — Single-axis single-run file  (headers: AX  or  GX)
    //   Two columns: Rate + one value.
    //
    // Column-to-axis mapping is done by HEADER NAME, not position.
    // Files are matched to axes by filename OR by headers — whichever works.
    // ────────────────────────────────────────────────────────────────────────

    // Map a normalised header token to an internal axis key
    const HEADER_TO_KEY = {
      gx: "gyroX", gy: "gyroY", gz: "gyroZ",
      ax: "accX",  ay: "accY",  az: "accZ",
      gt: "temp",  at: "accTemp",
      "gyro_x": "gyroX", "gyro_y": "gyroY", "gyro_z": "gyroZ",
      "acc_x":  "accX",  "acc_y":  "accY",  "acc_z":  "accZ",
    };

    // Given a header row, return the axis key that ALL data columns map to
    // (used for Format B where every data column is the same axis)
    const detectSingleAxisKey = (headers) => {
      // headers[0] = "Rates" or similar — skip it
      // Check if all data headers are the same token
      const dataHeaders = headers.slice(1).map(h => h.toLowerCase().trim());
      if (dataHeaders.length === 0) return null;
      const unique = [...new Set(dataHeaders)];
      if (unique.length === 1) return HEADER_TO_KEY[unique[0]] || null;
      return null; // not single-axis
    };

    // Given a header row, return { colIndex → axisKey } for multi-axis files
    const detectMultiAxisMap = (headers) => {
      const map = {};
      headers.forEach((h, idx) => {
        if (idx === 0) return; // skip the rate column
        const key = HEADER_TO_KEY[h.toLowerCase().trim()];
        if (key && !(key in Object.values(map))) map[idx] = key;
      });
      return Object.keys(map).length > 1 ? map : null; // only use if ≥2 axes found
    };

    // avg of valid (non-NaN) numbers in an array
    const avgVals = (arr) => {
      const valid = arr.map(parseFloat).filter(v => !isNaN(v));
      return valid.length ? valid.reduce((s, v) => s + v, 0) / valid.length : null;
    };

    const fileRowsToReadings = (setFiles) => {
      const rateMap = new Map();

      const mergeEntry = (rate, key, value) => {
        if (value === null || value === undefined) return;
        if (!rateMap.has(rate)) rateMap.set(rate, { rate });
        rateMap.get(rate)[key] = value;
      };

      setFiles.forEach((fileData) => {
        const { headers, rows } = fileData;
        if (!rows || rows.length === 0) return;

        // ── Detect format from headers ───────────────────────────
        const singleAxisKey = detectSingleAxisKey(headers);
        const multiAxisMap  = !singleAxisKey ? detectMultiAxisMap(headers) : null;

        // ── FORMAT A: multi-axis all-in-one file ─────────────────
        if (multiAxisMap) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            Object.entries(multiAxisMap).forEach(([colIdx, key]) => {
              const v = parseFloat(row[colIdx]);
              if (!isNaN(v)) mergeEntry(rate, key, v);
            });
          });
          return; // done with this file
        }

        // ── FORMAT B: single-axis multi-run (repeated same header) ─
        if (singleAxisKey) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            // Average all data columns (skip col 0 = rate)
            const avg = avgVals(row.slice(1));
            mergeEntry(rate, singleAxisKey, avg);
          });
          return;
        }

        // ── FORMAT C: single-axis single-run OR filename-based match ─
        // Try to infer axis from filename
        const fname = fileData.fileName.toLowerCase().replace(/\.txt$/, "").replace(/[^a-z0-9]/g, "_");
        let fnameKey = null;
        for (const [pattern, key] of Object.entries(HEADER_TO_KEY)) {
          // Match filename tokens like "ax", "gx", "gyro_x", "acc_y" etc.
          if (fname === pattern || fname.startsWith(pattern + "_") || fname.endsWith("_" + pattern) || fname.includes("_" + pattern + "_")) {
            fnameKey = key; break;
          }
        }
        const axisKey = fnameKey || (headers[1] ? HEADER_TO_KEY[headers[1].toLowerCase().trim()] : null);

        if (axisKey) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            // Average all data columns if multiple, else use col 1
            const dataVals = row.slice(1).map(parseFloat).filter(v => !isNaN(v));
            const avg = dataVals.length ? dataVals.reduce((s,v)=>s+v,0)/dataVals.length : null;
            mergeEntry(rate, axisKey, avg);
            // Check for temp columns if this is a multi-column file
            if (row.length > 7) { const t = parseFloat(row[7]); if (!isNaN(t) && t !== 0) mergeEntry(rate, "temp", t); }
            if (row.length > 8) { const t = parseFloat(row[8]); if (!isNaN(t) && t !== 0) mergeEntry(rate, "accTemp", t); }
          });
        } else {
          // Last-resort: assign columns positionally as GX GY GZ AX AY AZ
          const colKeys = ["gyroX","gyroY","gyroZ","accX","accY","accZ"];
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            for (let c = 1; c < Math.min(row.length, 7); c++) {
              const v = parseFloat(row[c]);
              if (!isNaN(v)) mergeEntry(rate, colKeys[c-1], v);
            }
            if (row.length > 7) { const t = parseFloat(row[7]); if (!isNaN(t) && t !== 0) mergeEntry(rate, "temp", t); }
            if (row.length > 8) { const t = parseFloat(row[8]); if (!isNaN(t) && t !== 0) mergeEntry(rate, "accTemp", t); }
          });
        }
      });

      return Array.from(rateMap.values()).sort((a, b) => a.rate - b.rate);
    };

    try {
      const allComputedOutputs = await Promise.all(
        groupedSets.map(async ({ setName, files }) => {
          const readings = fileRowsToReadings(files);
          try {
            const data = await predictANN(readings);
            return {
              setName,
              gyroBias:         data.gyroBias,
              accBias:          data.accBias,
              gyroMisalignment: data.gyroMisalignment,
              accMisalignment:  data.accMisalignment,
              method:           data.method,
              trainingLoss:     data.training_loss,
              epochsTrained:    data.epochs_trained,
              usedTemperature:  data.used_temperature,
            };
          } catch (err) {
            const errMsg = err?.message || "Unknown error";
            setAnnError(`ANN failed for set "${setName}": ${errMsg}`);
            return {
              setName,
              method: "ANN-PyTorch",
              gyroBias: { x: null, y: null, z: null },
              accBias:  { x: null, y: null, z: null },
              gyroMisalignment: [[0,0,0],[0,0,0],[0,0,0]],
              accMisalignment:  [[0,0,0],[0,0,0],[0,0,0]],
              error: errMsg,
            };
          }
        })
      );
      setOutputData(allComputedOutputs);
      setActiveOutputSet(0);
    } catch (err) {
      setAnnError("ANN computation failed: " + (err.message || "Unknown error"));
    } finally {
      setAnnLoading(false);
    }
    // ────────────────────────────────────────────────────────────

    setImportSetData(groupedSets);
    setImportSetMsg(`✅ Loaded ${groupedSets.length} set(s) with ${parsed.length} file(s) total. All data displayed below.`);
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

  // ── DOWNLOAD PDF ─────────────────────────────────────────────
  const handleDownloadPDF = async () => {
    if (!ins) return;
    setPdfLoading(true);
    try {
      const sets = ins.sets || [];
      const reportDate = new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" });

      // ── Helper: single info row ──────────────────────────────
      const infoRow = (label, value) =>
        `<tr>
           <td style="padding:7px 16px 7px 0;font-size:13px;font-weight:600;color:#1e3a5f;white-space:nowrap;vertical-align:top;width:180px">${label}</td>
           <td style="padding:7px 0;font-size:13px;color:#333;vertical-align:top">: &nbsp;${value || "—"}</td>
         </tr>`;

      // ── Helper: bias value rows ──────────────────────────────
      const biasValueRows = (biasObj, sensorLabel) => {
        if (!biasObj) return infoRow(`${sensorLabel} Bias`, "<span style='color:#aaa;font-style:italic'>No data</span>");
        return ["x","y","z"].map(axis =>
          infoRow(`${sensorLabel} Bias ${axis.toUpperCase()}`,
            `<span style="font-family:monospace">${biasObj[axis] !== null && biasObj[axis] !== undefined ? Number(biasObj[axis]).toFixed(8) : "N/A"}</span>`)
        ).join("");
      };

      // ── Helper: 3×3 matrix table ─────────────────────────────
      const matrixBlock = (matrix, label) => {
        if (!matrix || !Array.isArray(matrix)) return "";
        const AL = ["X","Y","Z"];
        const hdr = AL.map(l => `<th style="border:1px solid #d1d5db;padding:6px 12px;background:#1e3a5f;color:#fff;font-size:11px;text-align:center">${l}</th>`).join("");
        const rowsHtml = matrix.map((rv, i) =>
          `<tr>${`<td style="border:1px solid #d1d5db;padding:6px 12px;background:#1e3a5f;color:#fff;font-size:11px;font-weight:700;text-align:center">${AL[i]}</td>`}
           ${rv.map((c,j)=>`<td style="border:1px solid #d1d5db;padding:6px 12px;font-size:11px;font-family:monospace;text-align:center;${i===j?"background:#eef2ff;font-weight:700;color:#1e3a5f":"color:#374151"}">${typeof c==="number"?c.toFixed(8):"N/A"}</td>`).join("")}</tr>`
        ).join("");
        return `
          <div style="margin-bottom:20px">
            <p style="font-size:12px;font-weight:700;color:#1e3a5f;margin:0 0 6px 0;text-transform:uppercase;letter-spacing:0.04em">${label}</p>
            <table style="border-collapse:collapse">
              <thead><tr><th style="border:1px solid #d1d5db;padding:6px 12px;background:#1e3a5f;color:#fff;font-size:11px"></th>${hdr}</tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>`;
      };

      // ── Build set sections ───────────────────────────────────
      let setSections = "";
      if (sets.length === 0) {
        setSections = `<p style="font-size:13px;color:#888;font-style:italic;margin-top:16px">No calibration sets found for this INS unit.</p>`;
      } else {
        sets.forEach((set, idx) => {
          const setOut = outputData.find(o => o.setName === set.setName);
          const numFiles = set.readings ? set.readings.length : 0;
          const createdDate = ins.createdAt ? new Date(ins.createdAt).toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" }) : "—";

          const biasBlock = setOut
            ? `<table style="border-collapse:collapse;width:100%">
                 <tbody>
                   ${biasValueRows(setOut.gyroBias, "Gyro")}
                   ${biasValueRows(setOut.accBias, "Acc")}
                 </tbody>
               </table>`
            : `<p style="font-size:12px;color:#888;font-style:italic;margin:4px 0">No output computed yet — import calibration files in the INS module to generate bias and misalignment values.</p>`;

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
                ${setOut ? `
                <div style="border-top:1px solid #e5e7eb;padding-top:14px;margin-top:14px">
                  <p style="font-size:13px;font-weight:700;color:#1e3a5f;margin:0 0 14px 0;text-transform:uppercase;letter-spacing:0.04em">Misalignment Matrices</p>
                  <div style="display:flex;gap:40px;flex-wrap:wrap">
                    ${matrixBlock(setOut.gyroMisalignment, "Gyro Misalignment Matrix")}
                    ${matrixBlock(setOut.accMisalignment, "Acc Misalignment Matrix")}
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
    h1 { color: #1e3a5f; font-size: 22px; margin: 0 0 4px 0; }
    .subtitle { color: #64748b; font-size: 13px; margin: 0 0 20px 0; }
    .header-bar { background: #1e3a5f; color: #fff; padding: 14px 20px; border-radius: 8px; margin-bottom: 20px; }
    .header-bar h1 { color: #fff; margin: 0; }
    .meta-box { border: 1px solid #d1d5db; border-radius: 6px; padding: 16px 20px; background: #f8fafc; margin-bottom: 20px; }
    .divider { border: none; border-top: 2px solid #1e3a5f; margin: 20px 0; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div class="header-bar">
    <h1>INS Calibration Report</h1>
    <p style="margin:4px 0 0 0;font-size:13px;color:#93c5fd">Serial Number: ${ins.serialNumber}</p>
  </div>

  <div class="meta-box">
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

  <hr class="divider"/>

  <h2 style="color:#1e3a5f;font-size:16px;margin:0 0 4px 0">Calibration Sets</h2>
  <p style="color:#64748b;font-size:12px;margin:0 0 8px 0">Bias and misalignment output for each calibration set</p>
  ${setSections}
</body>
</html>`;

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
              <button onClick={() => { setShowImportSetPanel(true); setActiveTab("table"); }}
                className="bg-purple-700 text-white px-4 py-2 rounded-lg hover:bg-purple-800 transition text-sm font-semibold flex items-center gap-1">
                📂 Import Set
              </button>
            </div>
          </div>

          {/* EMPTY STATE — shown only when no sets exist yet */}
          {ins.sets.length === 0 && (
            <div className="bg-white rounded-xl shadow p-8 text-center mb-6">
              <div className="text-5xl mb-3">📂</div>
              <p className="text-gray-600 font-semibold text-lg mb-1">No sets yet</p>
              <p className="text-gray-400 text-sm mb-4">
                Import a folder containing calibration files to create sets. Each subfolder becomes one set.
              </p>
              <button
                onClick={() => { setShowImportSetPanel(true); setActiveTab("table"); }}
                className="bg-purple-700 text-white px-5 py-2.5 rounded-lg hover:bg-purple-800 transition text-sm font-semibold inline-flex items-center gap-2"
              >
                📂 Import Calibration Set
              </button>
            </div>
          )}

          {/* VIEW TAB SWITCHER */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <button onClick={() => setActiveTab("table")}
              className={"px-4 py-2 rounded-lg text-sm font-semibold transition " +
                (activeTab === "table" ? "bg-blue-900 text-white" : "bg-white text-gray-600 hover:bg-gray-200")}>
              📋 Data Table
            </button>
            <button onClick={() => setActiveTab("output")}
              className={"px-4 py-2 rounded-lg text-sm font-semibold transition " +
                (activeTab === "output" ? "bg-blue-900 text-white" : "bg-white text-gray-600 hover:bg-gray-200")}>
              📊 Output
            </button>
          </div>

          {/* GENERAL MESSAGE */}
          {msg && (
            <div className={"p-3 rounded-lg mb-4 text-sm font-medium " +
              (msg.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
              {msg}
            </div>
          )}

          {/* ── IMPORT CALIBRATION SET PANEL ─────────────────── */}
          {activeTab === "table" && (
            <div className="mb-4">
              <button
                onClick={() => { setShowImportSetPanel((p) => !p); setImportSetMsg(""); setExpandedFileKey(null); }}
                className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold">
                <span>📂</span>
                {showImportSetPanel ? "Hide Set Import" : importSetData.length > 0 ? `Import Calibration Set (${importSetData.length} set${importSetData.length > 1 ? "s" : ""} loaded)` : "Import Calibration Set"}
              </button>

              {showImportSetPanel && (
                <div className="mt-3 bg-white border border-indigo-100 rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-gray-800 mb-1">Import Calibration Sets</h4>
                  <p className="text-sm text-gray-500 mb-1">
                    Select a <strong>parent folder</strong> containing multiple set subfolders (e.g. <code className="bg-gray-100 px-1 rounded text-xs">set1/</code>, <code className="bg-gray-100 px-1 rounded text-xs">set2/</code>…),
                    or select individual <code className="bg-gray-100 px-1 rounded text-xs">.txt</code> files directly.
                  </p>
                  <p className="text-xs text-indigo-500 mb-4 font-medium">
                    📌 Each subfolder = one set. Files named <code className="bg-gray-100 px-1 rounded text-xs">gx.txt</code>, <code className="bg-gray-100 px-1 rounded text-xs">gy.txt</code>, <code className="bg-gray-100 px-1 rounded text-xs">gz.txt</code>, <code className="bg-gray-100 px-1 rounded text-xs">ax.txt</code>, etc. All sets are displayed simultaneously.
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                      <span>📂</span> Select Parent Folder
                      <input ref={importSetRef} type="file" multiple webkitdirectory="" directory=""
                        accept=".txt" onChange={handleImportSetSelect} className="hidden" />
                    </label>
                    <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                      <span>📄</span> Select .txt Files
                      <input type="file" multiple accept=".txt" onChange={handleImportSetSelect} className="hidden" />
                    </label>
                    {importSetFiles.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-green-600 font-medium">✓ {importSetFiles.length} file(s) selected</span>
                        <button onClick={() => { setImportSetFiles([]); if (importSetRef.current) importSetRef.current.value = ""; setImportSetMsg(""); setExpandedFileKey(null); }}
                          className="text-gray-400 hover:text-red-500 text-xs">✕ Clear</button>
                      </div>
                    )}
                    <button onClick={handleImportSet} disabled={!importSetFiles.length}
                      className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold disabled:opacity-40 flex items-center gap-2">
                      📥 Import &amp; Show All Sets
                    </button>
                  </div>

                  {importSetMsg && (
                    <div className={"mt-3 p-3 rounded-lg text-sm font-medium " +
                      (importSetMsg.includes("✅") ? "bg-green-50 text-green-700 border border-green-200" :
                       importSetMsg.includes("⏳") ? "bg-blue-50 text-blue-700 border border-blue-200" :
                       "bg-red-50 text-red-600 border border-red-200")}>
                      {importSetMsg}
                    </div>
                  )}

                  {/* ── GROUPED SET DATA TABLES ── */}
                  {importSetData.length > 0 && (
                    <div className="mt-5">
                      {/* Set selector tabs */}
                      <div className="flex gap-2 flex-wrap mb-4">
                        {importSetData.map((group, gi) => (
                          <button
                            key={gi}
                            onClick={() => setActiveImportSet(gi)}
                            className={"px-4 py-1.5 rounded-full text-sm font-semibold transition " +
                              (activeImportSet === gi
                                ? "bg-blue-900 text-white shadow"
                                : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")}
                          >
                            {group.setName}
                          </button>
                        ))}
                      </div>
                      {/* Only show active set */}
                      {(() => {
                        const group = importSetData[activeImportSet];
                        if (!group) return null;
                        const gi = activeImportSet;
                        return (
                        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                          {/* Set header bar */}
                          <div className="bg-blue-900 text-white px-5 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-lg">📁</span>
                              <span className="font-bold tracking-wide text-sm">{group.setName}</span>
                              <span className="text-xs text-blue-300">{group.files.length} file(s)</span>
                              {savedSets.includes(group.setName) && (
                                <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-semibold">✓ Saved</span>
                              )}
                            </div>
                            <button
                              onClick={() => handleSaveSet(group.setName)}
                              className={
                                "px-3 py-1 rounded-lg text-xs font-bold transition " +
                                (savedSets.includes(group.setName)
                                  ? "bg-green-400 text-white cursor-default"
                                  : "bg-white text-blue-900 hover:bg-blue-50")
                              }
                            >
                              {savedSets.includes(group.setName) ? "✓ Saved" : "💾 Save"}
                            </button>
                          </div>

                          {/* File rows */}
                          <div className="divide-y divide-gray-100">
                            {group.files.map((fileData, fi) => {
                              const key = `${gi}-${fi}`;
                              const isExpanded = expandedFileKey === key;
                              return (
                                <div key={fi}>
                                  {/* Compact file row */}
                                  <div className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition">
                                    <div className="flex items-center gap-3">
                                      <span className="text-gray-400 text-sm">📄</span>
                                      <span className="font-semibold text-sm text-gray-800 tracking-wide">{fileData.fileName}</span>
                                      <span className="text-xs text-gray-400">{fileData.rows.length} row(s)</span>
                                    </div>
                                    <button
                                      onClick={() => setExpandedFileKey(isExpanded ? null : key)}
                                      className={
                                        "px-4 py-1.5 rounded-lg text-xs font-bold transition " +
                                        (isExpanded
                                          ? "bg-indigo-700 text-white hover:bg-indigo-800"
                                          : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200")
                                      }
                                    >
                                      {isExpanded ? "✕ Close" : "ℹ️ Info"}
                                    </button>
                                  </div>

                                  {/* Expanded table — only shown when Info is active */}
                                  {isExpanded && (
                                    <div className="border-t border-indigo-100 bg-gray-50 px-4 py-3">
                                      {fileData.headers.length === 0 ? (
                                        <p className="text-gray-400 text-sm py-2">No data found in this file.</p>
                                      ) : (
                                        <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
                                          <table className="w-full text-sm min-w-max">
                                            <thead>
                                              <tr>
                                                {fileData.headers.map((h, hi) => (
                                                  <th
                                                    key={hi}
                                                    className={
                                                      "px-4 py-2.5 text-center font-semibold border-b border-r text-xs " +
                                                      (hi === 0 ? "bg-blue-900 text-white sticky left-0 z-10" : "bg-indigo-700 text-white")
                                                    }
                                                  >
                                                    {h}
                                                  </th>
                                                ))}
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {fileData.rows.map((row, ri) => (
                                                <tr key={ri} className={"border-b transition " + (ri % 2 === 0 ? "bg-white hover:bg-indigo-50" : "bg-gray-50 hover:bg-indigo-50")}>
                                                  {row.map((cell, ci) => (
                                                    <td
                                                      key={ci}
                                                      className={
                                                        "px-4 py-1.5 text-center border-r text-xs " +
                                                        (ci === 0 ? "font-bold text-blue-900 bg-blue-50 sticky left-0 z-10" : "text-gray-700")
                                                      }
                                                    >
                                                      {cell}
                                                    </td>
                                                  ))}
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── SAVED CALIBRATION SETS (always visible when data exists) ── */}
          {activeTab === "table" && importSetData.length > 0 && !showImportSetPanel && (
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-3">
                <h3 className="text-base font-bold text-blue-900">📁 Calibration Sets</h3>
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-semibold">
                  {importSetData.length} set(s) loaded
                </span>
                <button
                  onClick={() => {
                    if (window.confirm("Clear all saved calibration set data for this INS?")) {
                      setImportSetData([]);
                      setOutputData([]);
                      setSavedSets([]);
                      localStorage.removeItem(`ins_setData_${id}`);
                      localStorage.removeItem(`ins_outputData_${id}`);
                      localStorage.removeItem(`ins_savedSets_${id}`);
                    }
                  }}
                  className="ml-auto text-xs text-red-400 hover:text-red-600 font-medium transition"
                >
                  🗑 Clear All
                </button>
              </div>
              <div className="space-y-4">
                {/* Set selector tabs */}
                <div className="flex gap-2 flex-wrap">
                  {importSetData.map((group, gi) => (
                    <button
                      key={gi}
                      onClick={() => setActiveImportSet(gi)}
                      className={"px-4 py-1.5 rounded-full text-sm font-semibold transition " +
                        (activeImportSet === gi
                          ? "bg-blue-900 text-white shadow"
                          : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")}
                    >
                      {group.setName}
                    </button>
                  ))}
                </div>
                {/* Only render the active set */}
                {(() => {
                  const group = importSetData[activeImportSet];
                  if (!group) return null;
                  const gi = activeImportSet;
                  return (
                    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                      {/* Set header bar */}
                      <div className="bg-blue-900 text-white px-5 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-lg">📁</span>
                          <span className="font-bold tracking-wide text-sm">{group.setName}</span>
                          <span className="text-xs text-blue-300">{group.files.length} file(s)</span>
                          {savedSets.includes(group.setName) && (
                            <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-semibold">✓ Saved</span>
                          )}
                        </div>
                        <button
                          onClick={() => handleSaveSet(group.setName)}
                          className={
                            "px-3 py-1 rounded-lg text-xs font-bold transition " +
                            (savedSets.includes(group.setName)
                              ? "bg-green-400 text-white cursor-default"
                              : "bg-white text-blue-900 hover:bg-blue-50")
                          }
                        >
                          {savedSets.includes(group.setName) ? "✓ Saved" : "💾 Save"}
                        </button>
                      </div>
                      {/* File rows */}
                      <div className="divide-y divide-gray-100">
                        {group.files.map((fileData, fi) => {
                          const key = `persistent-${gi}-${fi}`;
                          const isExpanded = expandedFileKey === key;
                          return (
                            <div key={fi}>
                              <div className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition">
                                <div className="flex items-center gap-3">
                                  <span className="text-gray-400 text-sm">📄</span>
                                  <span className="font-semibold text-sm text-gray-800 tracking-wide">{fileData.fileName}</span>
                                  <span className="text-xs text-gray-400">{fileData.rows.length} row(s)</span>
                                </div>
                                <button
                                  onClick={() => setExpandedFileKey(isExpanded ? null : key)}
                                  className={
                                    "px-4 py-1.5 rounded-lg text-xs font-bold transition " +
                                    (isExpanded
                                      ? "bg-indigo-700 text-white hover:bg-indigo-800"
                                      : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200")
                                  }
                                >
                                  {isExpanded ? "✕ Close" : "ℹ️ Info"}
                                </button>
                              </div>
                              {isExpanded && (
                                <div className="border-t border-indigo-100 bg-gray-50 px-4 py-3">
                                  {fileData.headers.length === 0 ? (
                                    <p className="text-gray-400 text-sm py-2">No data found in this file.</p>
                                  ) : (
                                    <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
                                      <table className="w-full text-sm min-w-max">
                                        <thead>
                                          <tr>
                                            {fileData.headers.map((h, hi) => (
                                              <th key={hi} className={"px-4 py-2.5 text-center font-semibold border-b border-r text-xs " + (hi === 0 ? "bg-blue-900 text-white sticky left-0 z-10" : "bg-indigo-700 text-white")}>
                                                {h}
                                              </th>
                                            ))}
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {fileData.rows.map((row, ri) => (
                                            <tr key={ri} className={"border-b transition " + (ri % 2 === 0 ? "bg-white hover:bg-indigo-50" : "bg-gray-50 hover:bg-indigo-50")}>
                                              {row.map((cell, ci) => (
                                                <td key={ci} className={"px-4 py-1.5 text-center border-r text-xs " + (ci === 0 ? "font-bold text-blue-900 bg-blue-50 sticky left-0 z-10" : "text-gray-700")}>
                                                  {cell}
                                                </td>
                                              ))}
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ── OUTPUT TAB ────────────────────────────────────── */}
          {activeTab === "output" && (
            <div className="space-y-6">

              {/* ── ANN STATUS BANNER ── */}
              {annLoading && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
                  <svg className="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  <div>
                    <p className="text-blue-700 font-semibold text-sm">PyTorch ANN training in progress…</p>
                    <p className="text-blue-500 text-xs">Training neural networks on your calibration data ({200} epochs). This takes a few seconds.</p>
                  </div>
                </div>
              )}

              {/* ── RECOMPUTE BUTTON ── */}
              {importSetData && importSetData.length > 0 && !annLoading && (
                <div className="flex justify-end">
                  <button
                    onClick={handleRecompute}
                    className="flex items-center gap-2 px-5 py-2 bg-blue-900 text-white rounded-full text-sm font-semibold hover:bg-blue-700 transition shadow"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582M20 20v-5h-.581M5.635 15A8 8 0 1118.364 9" />
                    </svg>
                    Recompute ANN
                  </button>
                </div>
              )}

              {annError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-red-700 font-semibold text-sm">⚠ ANN Computation Error</p>
                  <p className="text-red-500 text-xs mt-1">{annError}</p>
                  {importSetData && importSetData.length > 0 && (
                    <p className="text-red-400 text-xs mt-2">
                      Click <strong>Recompute ANN</strong> above to try again after ensuring the ML service is running.
                    </p>
                  )}
                </div>
              )}

              {outputData.length === 0 && !annLoading ? (
                <div className="bg-white rounded-xl shadow p-10 text-center">
                  <div className="text-5xl mb-4">📂</div>
                  <p className="text-gray-500 font-medium">No output computed yet.</p>
                  <p className="text-gray-400 text-sm mt-1">
                    Go to the <strong>Data Table</strong> tab, import a calibration set, and the output will appear here automatically.
                  </p>
                </div>
              ) : (
                <>
                  {/* ── SET SELECTOR TABS ── */}
                  {outputData.length > 1 && (
                    <div className="flex gap-2 flex-wrap">
                      {outputData.map((setOut, idx) => (
                        <button
                          key={setOut.setName}
                          onClick={() => setActiveOutputSet(idx)}
                          className={"px-5 py-2 rounded-full text-sm font-semibold transition " +
                            (activeOutputSet === idx
                              ? "bg-blue-900 text-white shadow"
                              : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")}
                        >
                          {setOut.setName}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* ── OUTPUT FOR SELECTED SET ── */}
                  {(() => {
                    const currentOutput = outputData[activeOutputSet];
                    if (!currentOutput) return null;
                    return (
                      <>
                        {/* ── ANN METADATA BADGE ── */}
                        {currentOutput.error ? (
                          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-2">
                            <p className="text-red-700 font-semibold text-sm">⚠ ANN computation failed for this set — showing fallback zeros.</p>
                            <p className="text-red-500 text-xs mt-1">{currentOutput.error}</p>
                            <p className="text-red-400 text-xs mt-1">Use the <strong>Recompute ANN</strong> button above to retry.</p>
                          </div>
                        ) : currentOutput.method && (
                          <div className="flex flex-wrap gap-3 mb-2">
                            <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-semibold">
                              🧠 {currentOutput.method}
                            </span>
                            {currentOutput.epochsTrained && (
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                                ⚡ {currentOutput.epochsTrained} epochs
                              </span>
                            )}
                            {currentOutput.trainingLoss !== undefined && (
                              <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                                📉 Loss: {Number(currentOutput.trainingLoss).toExponential(3)}
                              </span>
                            )}
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${currentOutput.usedTemperature ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-500'}`}>
                              🌡 Temp: {currentOutput.usedTemperature ? 'used' : 'not available'}
                            </span>
                          </div>
                        )}

                        {/* ── BIAS VALUES ── */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Gyro Bias */}
                          <div className="bg-white rounded-xl shadow overflow-hidden">
                            <div className="bg-blue-900 text-white px-5 py-3 flex items-center gap-2">
                              <span className="text-lg">🔵</span>
                              <span className="font-bold tracking-wide text-sm">Gyro Bias</span>
                            </div>
                            <div className="p-5 space-y-3">
                              {[
                                { label: "Bias X", value: currentOutput.gyroBias.x },
                                { label: "Bias Y", value: currentOutput.gyroBias.y },
                                { label: "Bias Z", value: currentOutput.gyroBias.z },
                              ].map(({ label, value }) => (
                                <div key={label} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                                  <span className="text-sm font-semibold text-blue-900">{label}</span>
                                  <span className="text-sm font-mono text-gray-700">
                                    {value !== null ? value.toFixed(6) : <span className="text-gray-400 italic">N/A</span>}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Acc Bias */}
                          <div className="bg-white rounded-xl shadow overflow-hidden">
                            <div className="bg-blue-900 text-white px-5 py-3 flex items-center gap-2">
                              <span className="text-lg">🟠</span>
                              <span className="font-bold tracking-wide text-sm">Acc Bias</span>
                            </div>
                            <div className="p-5 space-y-3">
                              {[
                                { label: "Bias X", value: currentOutput.accBias.x },
                                { label: "Bias Y", value: currentOutput.accBias.y },
                                { label: "Bias Z", value: currentOutput.accBias.z },
                              ].map(({ label, value }) => (
                                <div key={label} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                                  <span className="text-sm font-semibold text-blue-900">{label}</span>
                                  <span className="text-sm font-mono text-gray-700">
                                    {value !== null ? value.toFixed(6) : <span className="text-gray-400 italic">N/A</span>}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* ── MISALIGNMENT MATRICES ── */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Gyro Misalignment */}
                          {(() => {
                            const axisLabels = ["X", "Y", "Z"];
                            const m = currentOutput.gyroMisalignment;
                            return (
                              <div className="bg-white rounded-xl shadow overflow-hidden">
                                <div className="bg-blue-900 text-white px-5 py-3 flex items-center gap-2">
                                  <span className="text-lg">🔷</span>
                                  <span className="font-bold tracking-wide text-sm">Gyro Misalignment Matrix</span>
                                </div>
                                <div className="p-5">
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr>
                                          <th className="bg-blue-900 text-white px-3 py-2 text-center text-xs font-bold w-10"></th>
                                          {axisLabels.map((l) => (
                                            <th key={l} className="bg-blue-800 text-white px-4 py-2 text-center text-xs font-bold">{l}</th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {m.map((rowVals, i) => (
                                          <tr key={i} className="border-b last:border-0">
                                            <td className="bg-blue-900 text-white px-3 py-3 text-center text-xs font-bold">{axisLabels[i]}</td>
                                            {rowVals.map((cell, j) => (
                                              <td key={j} className={"px-4 py-3 text-center font-mono text-xs " +
                                                (i === j ? "bg-blue-50 font-bold text-blue-900" : "text-gray-700 hover:bg-gray-50")}>
                                                {cell.toFixed(6)}
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  <p className="text-xs text-gray-400 mt-3 italic">Diagonal = scale factors &nbsp;|&nbsp; Off-diagonal = cross-axis ratios</p>
                                </div>
                              </div>
                            );
                          })()}

                          {/* Acc Misalignment */}
                          {(() => {
                            const axisLabels = ["X", "Y", "Z"];
                            const m = currentOutput.accMisalignment;
                            return (
                              <div className="bg-white rounded-xl shadow overflow-hidden">
                                <div className="bg-blue-900 text-white px-5 py-3 flex items-center gap-2">
                                  <span className="text-lg">🔶</span>
                                  <span className="font-bold tracking-wide text-sm">Acc Misalignment Matrix</span>
                                </div>
                                <div className="p-5">
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr>
                                          <th className="bg-blue-900 text-white px-3 py-2 text-center text-xs font-bold w-10"></th>
                                          {axisLabels.map((l) => (
                                            <th key={l} className="bg-blue-800 text-white px-4 py-2 text-center text-xs font-bold">{l}</th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {m.map((rowVals, i) => (
                                          <tr key={i} className="border-b last:border-0">
                                            <td className="bg-blue-900 text-white px-3 py-3 text-center text-xs font-bold">{axisLabels[i]}</td>
                                            {rowVals.map((cell, j) => (
                                              <td key={j} className={"px-4 py-3 text-center font-mono text-xs " +
                                                (i === j ? "bg-orange-50 font-bold text-orange-800" : "text-gray-700 hover:bg-gray-50")}>
                                                {cell.toFixed(6)}
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  <p className="text-xs text-gray-400 mt-3 italic">Diagonal = scale factors &nbsp;|&nbsp; Off-diagonal = cross-axis ratios</p>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </>
                    );
                  })()}
                </>
              )}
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
