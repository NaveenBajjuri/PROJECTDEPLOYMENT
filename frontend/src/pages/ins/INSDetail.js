/* eslint-disable no-unused-vars */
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

import React, { useEffect, useReducer, useCallback, useRef, useState } from "react";
import {
  deviceDetailReducer,
  deviceDetailInitialState,
  DETAIL_ACTIONS,
} from "../../reducers/deviceDetailReducer";
import { useParams, useNavigate } from "react-router-dom";
import insService from "../../services/insService";
import { profileService } from "../../services/profileService";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import api from "../../api/api";
import { predictANN } from "../../api/mlApi";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { clearToken, getRoleFromToken } from "../../utils/tokenUtils";

// --- SENSOR COLUMNS -------------------------------------------
const SENSOR_COLUMNS = [
  { key: "gyroX", label: "GX" },
  { key: "gyroY", label: "GY" },
  { key: "gyroZ", label: "GZ" },
  { key: "accX", label: "AX" },
  { key: "accY", label: "AY" },
  { key: "accZ", label: "AZ" },
  { key: "temp", label: "GT" },
  { key: "accTemp", label: "AT" },
  { key: "errCount", label: "ERR_CNT" },
];

// All axis options for the custom graph (index 1–6 = first 6 sensor cols)
const AXIS_OPTIONS = SENSOR_COLUMNS.slice(0, 6).map((c, i) => ({
  no: i + 1,
  key: c.key,
  label: c.label,
}));

const AXIS_COLORS = ["#6366f1", "#ef4444", "#f97316", "#14b8a6", "#8b5cf6", "#eab308"];

// --- GRAPH DEFINITIONS (hardcoded quick graphs) ---------------
const QUICK_GRAPHS = [
  {
    key: "gyro",
    label: "📈 Gyro",
    title: "Gyroscope — GX, GY, GZ vs Rate",
    lines: [
      { dataKey: "gyroX", name: "GX", color: "#6366f1" },
      { dataKey: "gyroY", name: "GY", color: "#8b5cf6" },
      { dataKey: "gyroZ", name: "GZ", color: "#a855f7" },
    ],
  },
  {
    key: "accel",
    label: "📈 Accel",
    title: "Accelerometer — AX, AY, AZ vs Rate",
    lines: [
      { dataKey: "accX", name: "AX", color: "#ef4444" },
      { dataKey: "accY", name: "AY", color: "#f97316" },
      { dataKey: "accZ", name: "AZ", color: "#eab308" },
    ],
  },
  {
    key: "temp",
    label: "🌡️ Temp",
    title: "Temperature — GT, AT vs Rate",
    lines: [
      { dataKey: "temp", name: "GT", color: "#14b8a6" },
      { dataKey: "accTemp", name: "AT", color: "#005f73" },
    ],
  },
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

// --- Quick Graph Component -------------------------------------
function SensorGraph({ graphDef, chartData, highlightValue }) {
  if (!chartData || chartData.length === 0) {
    return (
      <p className="text-gray-400 text-sm mt-4">No data available. Import or enter data first.</p>
    );
  }
  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">{graphDef.title}</h3>
      <p className="text-sm text-gray-400 mb-4">
        X-axis = Rate (°) &nbsp;|&nbsp; Y-axis = Sensor value
      </p>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="rate"
            label={{ value: "Rate (°)", position: "insideBottom", offset: -15 }}
            tick={{ fontSize: 12 }}
          />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [value !== undefined ? value.toFixed(4) : "—", name]}
            labelFormatter={(label) => "Rate: " + label + "°"}
          />
          <Legend verticalAlign="top" height={36} />
          {highlightValue !== "" && !isNaN(parseFloat(highlightValue)) && (
            <ReferenceLine
              y={parseFloat(highlightValue)}
              stroke="#f43f5e"
              strokeDasharray="5 5"
              label={{ value: `= ${highlightValue}`, fill: "#f43f5e", fontSize: 11 }}
            />
          )}
          {graphDef.lines.map((line) => (
            <Line
              key={line.dataKey}
              type="monotone"
              dataKey={line.dataKey}
              name={line.name}
              stroke={line.color}
              strokeWidth={2}
              dot={{ r: 4, fill: line.color }}
              activeDot={{ r: 6 }}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// --- Custom Axis Graph Component ------------------------------
// eslint-disable-next-line no-unused-vars
function CustomAxisGraph({ chartData, axisConfigs, highlightValue, filterAxis }) {
  if (!chartData || chartData.length === 0) {
    return (
      <p className="text-gray-400 text-sm mt-4">No data available. Import or enter data first.</p>
    );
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
        X = <strong>{xAxisConfig ? xAxisConfig.label : "Rate"}</strong> &nbsp;|&nbsp; Y ={" "}
        <strong>{yAxisConfigs.map((a) => a.label).join(", ") || "—"}</strong>
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey={xKey}
            label={{
              value: xAxisConfig ? xAxisConfig.label : "Rate (°)",
              position: "insideBottom",
              offset: -15,
            }}
            tick={{ fontSize: 12 }}
          />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [value !== undefined ? value.toFixed(4) : "—", name]}
            labelFormatter={(label) => (xAxisConfig ? xAxisConfig.label : "Rate") + ": " + label}
          />
          <Legend verticalAlign="top" height={36} />
          {!isNaN(hvNum) && highlightValue !== "" && (
            <ReferenceLine
              y={hvNum}
              stroke="#f43f5e"
              strokeDasharray="5 5"
              label={{ value: `= ${highlightValue}`, fill: "#f43f5e", fontSize: 11 }}
            />
          )}
          {yAxisConfigs.map((a, i) => (
            <Line
              key={a.key}
              type="monotone"
              dataKey={a.key}
              name={a.label}
              stroke={AXIS_COLORS[i % AXIS_COLORS.length]}
              strokeWidth={2}
              dot={({ cx, cy, payload }) => {
                const isHL = filterAxis && !isNaN(hvNum) && highlightedRates.has(payload.rate);
                return (
                  <circle
                    key={cx}
                    cx={cx}
                    cy={cy}
                    r={isHL ? 7 : 4}
                    fill={isHL ? "#f43f5e" : AXIS_COLORS[i % AXIS_COLORS.length]}
                    stroke={isHL ? "#fff" : "none"}
                    strokeWidth={2}
                  />
                );
              }}
              activeDot={{ r: 6 }}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      {highlightedRates.size > 0 && (
        <p className="text-xs text-rose-600 mt-2 font-medium">
          🔴 {highlightedRates.size} point(s) match value {highlightValue} on{" "}
          {filterAxis ? SENSOR_COLUMNS.find((c) => c.key === filterAxis)?.label : "—"}
        </p>
      )}
    </div>
  );
}

// --- MAIN COMPONENT -------------------------------------------
function INSDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(deviceDetailReducer, id, (insId) => {
    // Lazy initializer: load persisted INS-specific data from localStorage
    // directly into the initial state. This runs synchronously before any
    // effect, so persist effects never overwrite saved data with [].
    let importSetData = [];
    let outputData = [];
    let savedSets = {};
    try {
      const s = localStorage.getItem(`ins_setData_${insId}`);
      if (s) importSetData = JSON.parse(s);
    } catch {}
    try {
      const s = localStorage.getItem(`ins_outputData_${insId}`);
      if (s) outputData = JSON.parse(s);
    } catch {}
    try {
      const s = localStorage.getItem(`ins_savedSets_${insId}`);
      if (s) savedSets = JSON.parse(s);
    } catch {}
    return { ...deviceDetailInitialState, importSetData, outputData, savedSets };
  });
  const {
    device: ins,
    activeSet,
    editReadings,
    loading,
    saving,
    msg,
    activeTab,
    user,
    showUploadPanel,
    uploadFiles,
    uploading,
    uploadMsg,
    uploadDates: setUploadDates,
    showImportSetPanel,
    importSetFiles,
    importSetData,
    importSetMsg,
    annLoading,
    annError,
    expandedFileKey,
    savedSets,
    outputData,
    activeOutputSet,
    activeImportSet,
    chartData,
    showDeleteModal,
    deleting,
    pdfGenerating,
    pdfLoading,
    axisConfigs,
    highlightValue,
    filterAxis,
    addingSet,
    saveCalMsg,
  } = state;

  // -- FOLDER UPLOAD STATE ------------------------------------
  const folderInputRef = useRef(null);

  // -- IMPORT CALIBRATION SET STATE --------------------------
  // Persisted: load from localStorage on mount
  const importSetRef = useRef(null);
  // key = "groupIndex-fileIndex", value = true if expanded
  // Track which set names have been saved

  // -- PENDING FOLDER CONFIRMATION STATE (replaces browser native upload dialog) --
  const [pendingFolderFiles, setPendingFolderFiles] = useState(null); // { files, folderName }

  // -- FOLDER PICKER using File System Access API (no browser dialog) -------------
  const handleSelectParentFolder = async () => {
    try {
      // showDirectoryPicker does NOT trigger the browser's "Upload X files?" dialog
      const dirHandle = await window.showDirectoryPicker({ mode: "read" });
      const folderName = dirHandle.name;
      const collectedFiles = [];

      const readDir = async (handle, relativePath) => {
        for await (const [name, entry] of handle.entries()) {
          if (entry.kind === "file" && name.toLowerCase().endsWith(".txt")) {
            const file = await entry.getFile();
            // Attach a synthetic webkitRelativePath so existing logic works
            Object.defineProperty(file, "webkitRelativePath", {
              value: relativePath ? `${relativePath}/${name}` : name,
              writable: false,
            });
            collectedFiles.push(file);
          } else if (entry.kind === "directory") {
            const subPath = relativePath ? `${relativePath}/${name}` : name;
            await readDir(entry, subPath);
          }
        }
      };

      await readDir(dirHandle, folderName);

      if (collectedFiles.length === 0) {
        dispatch({
          type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
          payload: "❌ No .txt files found in the selected folder.",
        });
        return;
      }

      // Show in-UI confirmation card instead of browser native dialog
      setPendingFolderFiles({ files: collectedFiles, folderName });
    } catch (err) {
      // User cancelled the picker — no error shown
      if (err.name !== "AbortError") {
        dispatch({
          type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
          payload: "❌ Could not read folder: " + err.message,
        });
      }
    }
  };

  const handleConfirmFolderImport = () => {
    if (!pendingFolderFiles) return;
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_FILES, payload: pendingFolderFiles.files });
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_DATA, payload: [] });
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" });
    setPendingFolderFiles(null);
  };

  const handleCancelFolderImport = () => {
    setPendingFolderFiles(null);
  };

  // -- OUTPUT TAB STATE ---------------------------------------
  // Persisted: load from localStorage on mount

  // -- CHART DATA ---------------------------------------------

  // -- DELETE INS STATE ---------------------------------------
  // eslint-disable-next-line no-unused-vars

  // -- PDF DOWNLOAD STATE -------------------------------------

  // -- CUSTOM GRAPH STATE -------------------------------------
  // axisConfigs: [{ no, key, label, role: "X"|"Y"|null }]
  // eslint-disable-next-line no-unused-vars
  // Value picker / filter
  // eslint-disable-next-line no-unused-vars

  const isAdmin = getRoleFromToken() === "Admin";

  // -- FETCH --------------------------------------------------
  const fetchINS = useCallback(async () => {
    dispatch({ type: DETAIL_ACTIONS.SET_LOADING, payload: true });
    try {
      const res = await insService.getById(id);
      dispatch({ type: DETAIL_ACTIONS.SET_DEVICE, payload: res.data });
      return res.data;
    } catch (err) {
      dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "Failed to load INS data" });
      return null;
    } finally {
      dispatch({ type: DETAIL_ACTIONS.SET_LOADING, payload: false });
    }
  }, [id]);

  // Silent refresh — updates device data WITHOUT showing loading spinner (no page flicker)
  const silentRefresh = useCallback(async () => {
    try {
      const res = await insService.getById(id);
      dispatch({ type: DETAIL_ACTIONS.SET_DEVICE, payload: res.data });
      return res.data;
    } catch {
      return null;
    }
  }, [id]);

  useEffect(() => {
    fetchINS();
    profileService
      .getMe()
      .then((res) => dispatch({ type: DETAIL_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
  }, [fetchINS]);

  useEffect(() => {
    if (!ins || !ins.sets[activeSet]) return;
    const set = ins.sets[activeSet];
    const hasFileLinks =
      set.files && typeof set.files === "object" && Object.keys(set.files).length > 0;

    if (hasFileLinks) {
      // Set has file-path-based storage — readings[] in DB is intentionally empty.
      // Fetch parsed readings from the server by re-reading the stored axis files.
      insService
        .getSetReadings(id, set.setName)
        .then((res) => {
          dispatch({
            type: DETAIL_ACTIONS.SET_EDIT_READINGS,
            payload: res.data.readings || [],
          });
        })
        .catch(() => {
          dispatch({
            type: DETAIL_ACTIONS.SET_EDIT_READINGS,
            payload: JSON.parse(JSON.stringify(set.readings || [])),
          });
        });
    } else {
      // Manually-entered or legacy single-file upload — use DB readings array directly
      dispatch({
        type: DETAIL_ACTIONS.SET_EDIT_READINGS,
        payload: JSON.parse(JSON.stringify(set.readings || [])),
      });
    }
  }, [ins, activeSet, id]);

  useEffect(() => {
    dispatch({ type: DETAIL_ACTIONS.SET_CHART_DATA, payload: buildChartData(editReadings) });
  }, [editReadings]);

  // -- PERSIST importSetData, outputData, savedSets to localStorage ----
  // Loading is handled by the useReducer lazy initializer above, so these
  // effects only need to write — no load effect, no race condition.
  useEffect(() => {
    // Strip rawFiles (File objects) before serialising — they cannot be JSON-stringified
    try {
      localStorage.setItem(
        `ins_setData_${id}`,
        JSON.stringify(importSetData.map(({ rawFiles, ...rest }) => rest))
      );
    } catch {}
  }, [importSetData, id]);

  useEffect(() => {
    try {
      localStorage.setItem(`ins_outputData_${id}`, JSON.stringify(outputData));
    } catch {}
  }, [outputData, id]);

  useEffect(() => {
    try {
      localStorage.setItem(`ins_savedSets_${id}`, JSON.stringify(savedSets));
    } catch {}
  }, [savedSets, id]);

  const currentQuickGraph = QUICK_GRAPHS.find((g) => g.key === activeTab);

  // ── SAVE A SINGLE CALIBRATION SET ────────────────────────
  // Uploads the actual .txt files to the server so the DB stores
  // file paths (links) instead of parsed data arrays.
  const handleSaveSet = async (setName) => {
    const group = importSetData.find((g) => g.setName === setName);
    if (!group) {
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload: `❌ No data found for set "${setName}".`,
      });
      return;
    }

    // Use raw File objects for upload — DB will store disk paths, not arrays
    const rawFiles = group.rawFiles || [];
    if (rawFiles.length === 0) {
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload: `❌ No uploadable files for set "${setName}". Please re-import the files.`,
      });
      return;
    }

    try {
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload: `⏳ Uploading set "${setName}" files to server…`,
      });
      const formData = new FormData();
      rawFiles.forEach((f) => formData.append("files", f));
      await insService.uploadSetFiles(id, setName, formData);
      dispatch({ type: DETAIL_ACTIONS.SET_SAVED_SETS, payload: { ...savedSets, [setName]: true } });
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload: `✅ Set "${setName}" saved — file paths stored in database.`,
      });
      await silentRefresh();
      setTimeout(() => dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" }), 4000);
    } catch (err) {
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload:
          `❌ Failed to save set "${setName}": ` + (err.response?.data?.message || err.message),
      });
    }
  };

  // -- MANUAL CELL EDIT ---------------------------------------
  const handleCellChange = (rowIndex, field, value) => {
    const updated = [...editReadings];
    updated[rowIndex][field] = value === "" ? null : parseFloat(value);
    dispatch({ type: DETAIL_ACTIONS.SET_EDIT_READINGS, payload: updated });
  };

  // -- SAVE ---------------------------------------------------
  const handleSave = async () => {
    dispatch({ type: DETAIL_ACTIONS.SET_SAVING, payload: true });
    dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "" });
    try {
      await insService.updateData(id, {
        setName: ins.sets[activeSet].setName,
        readings: editReadings,
      });
      dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "OK Data saved successfully!" });
      silentRefresh();
    } catch (err) {
      dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "X Failed to save data" });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.SET_SAVING, payload: false });
    }
  };

  // -- FOLDER UPLOAD ------------------------------------------
  const handleFolderSelect = (e) => {
    const files = Array.from(e.target.files || []);
    dispatch({ type: DETAIL_ACTIONS.SET_UPLOAD_FILES, payload: files });
    dispatch({ type: DETAIL_ACTIONS.SET_UPLOAD_MSG, payload: "" });
  };

  const handleFolderUpload = async () => {
    if (!uploadFiles.length) {
      dispatch({
        type: DETAIL_ACTIONS.SET_UPLOAD_MSG,
        payload: "X Please select a folder or files first.",
      });
      return;
    }

    // Filter valid files client-side before sending
    const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
    const validFiles = Array.from(uploadFiles)
      .filter((f) => validExts.includes(f.name.toLowerCase().split(".").pop()))
      .sort((a, b) => a.name.localeCompare(b.name)); // sort alphabetically so Set1=first file

    if (validFiles.length === 0) {
      dispatch({
        type: DETAIL_ACTIONS.SET_UPLOAD_MSG,
        payload: "X No valid data files found (PDF, DOCX, TXT, TSV).",
      });
      return;
    }

    dispatch({ type: DETAIL_ACTIONS.SET_UPLOADING, payload: true });
    dispatch({ type: DETAIL_ACTIONS.SET_UPLOAD_MSG, payload: "" });

    try {
      // Send ALL files in one request — backend creates/fills one set per file
      const formData = new FormData();
      validFiles.forEach((f) => formData.append("files", f));

      const res = await insService.uploadFolder(id, formData);

      const { imported, failed, totalSets } = res.data;
      const now = new Date().toLocaleString("en-IN");

      // Mark upload date for every successfully imported set
      const newDates = {};
      imported.forEach(({ setName }) => {
        newDates[setName] = now;
      });
      dispatch({
        type: DETAIL_ACTIONS.SET_UPLOAD_DATES,
        payload: { ...setUploadDates, ...newDates },
      });

      // Build result message
      let msg = `OK Imported ${imported.length} file(s) → ${imported.length} set(s) created/updated.`;
      if (failed.length > 0) {
        msg += ` !️ ${failed.length} file(s) failed: ${failed.map((f) => f.fileName).join(", ")}`;
      }
      msg += ` (Total sets: ${totalSets})`;
      dispatch({ type: DETAIL_ACTIONS.SET_UPLOAD_MSG, payload: msg });

      // Refresh INS and jump to Set1 of the imported batch
      const freshIns = await silentRefresh();
      if (freshIns && imported.length > 0) {
        const firstSetIdx = freshIns.sets.findIndex((s) => s.setName === imported[0].setName);
        if (firstSetIdx !== -1)
          dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_SET, payload: firstSetIdx });
      }
    } catch (err) {
      const errMsg = err?.response?.data?.message || err.message || "Unknown error";
      dispatch({ type: DETAIL_ACTIONS.SET_UPLOAD_MSG, payload: `X Upload failed: ${errMsg}` });
    }

    dispatch({ type: DETAIL_ACTIONS.SET_UPLOAD_FILES, payload: [] });
    if (folderInputRef.current) folderInputRef.current.value = "";
    dispatch({ type: DETAIL_ACTIONS.SET_UPLOADING, payload: false });
  };

  // -- IMPORT CALIBRATION SET (local .txt files → preview tables, multi-set) --
  const handleImportSetSelect = (e) => {
    const files = Array.from(e.target.files || []);
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_FILES, payload: files });
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_DATA, payload: [] });
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" });
  };

  const parseSetFile = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result || "";
        const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
        if (lines.length === 0) {
          resolve({
            fileName: file.name,
            headers: [],
            rows: [],
            relativePath: file.webkitRelativePath || file.name,
          });
          return;
        }
        // Support tab, comma, OR multiple spaces as delimiter
        const splitLine = (l) => {
          if (l.includes("\t")) return l.split("\t").map((c) => c.trim());
          if (l.includes(",")) return l.split(",").map((c) => c.trim());
          return l.trim().split(/\s+/); // space-separated
        };
        const headers = splitLine(lines[0]);
        const rows = lines.slice(1).map((l) => splitLine(l));
        resolve({
          fileName: file.name,
          headers,
          rows,
          relativePath: file.webkitRelativePath || file.name,
        });
      };
      reader.onerror = () =>
        resolve({
          fileName: file.name,
          headers: [],
          rows: [],
          relativePath: file.webkitRelativePath || file.name,
        });
      reader.readAsText(file);
    });
  };

  // -- RECOMPUTE: re-run ANN on already-imported importSetData ----------------
  const handleRecompute = async () => {
    if (!importSetData || importSetData.length === 0) {
      dispatch({
        type: DETAIL_ACTIONS.SET_ANN_ERROR,
        payload: "No imported data to recompute. Please import calibration files first.",
      });
      return;
    }

    dispatch({ type: DETAIL_ACTIONS.SET_ANN_LOADING, payload: true });
    dispatch({ type: DETAIL_ACTIONS.SET_ANN_ERROR, payload: null });

    // Reuse the same fileRowsToReadings logic inline (defined inside handleImportSet)
    const HEADER_TO_KEY_R = {
      gx: "gyroX",
      gy: "gyroY",
      gz: "gyroZ",
      ax: "accX",
      ay: "accY",
      az: "accZ",
      gt: "temp",
      at: "accTemp",
      gyro_x: "gyroX",
      gyro_y: "gyroY",
      gyro_z: "gyroZ",
      acc_x: "accX",
      acc_y: "accY",
      acc_z: "accZ",
    };
    const detectSingleAxisKeyR = (headers) => {
      const dataHeaders = headers.slice(1).map((h) => h.toLowerCase().trim());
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
      const valid = arr.map(parseFloat).filter((v) => !isNaN(v));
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
        const multiAxisMap = !singleAxisKey ? detectMultiAxisMapR(headers) : null;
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
        const fname = (fileName || "")
          .toLowerCase()
          .replace(/\.txt$/, "")
          .replace(/[^a-z0-9]/g, "_");
        let fnameKey = null;
        for (const [pattern, key] of Object.entries(HEADER_TO_KEY_R)) {
          if (
            fname === pattern ||
            fname.startsWith(pattern + "_") ||
            fname.endsWith("_" + pattern) ||
            fname.includes("_" + pattern + "_")
          ) {
            fnameKey = key;
            break;
          }
        }
        const axisKey =
          fnameKey || (headers[1] ? HEADER_TO_KEY_R[headers[1].toLowerCase().trim()] : null);
        if (axisKey) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            const dataVals = row
              .slice(1)
              .map(parseFloat)
              .filter((v) => !isNaN(v));
            const avg = dataVals.length
              ? dataVals.reduce((s, v) => s + v, 0) / dataVals.length
              : null;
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
              gyroBias: data.gyroBias,
              accBias: data.accBias,
              gyroMisalignment: data.gyroMisalignment,
              accMisalignment: data.accMisalignment,
              method: data.method,
              trainingLoss: data.training_loss,
              epochsTrained: data.epochs_trained,
              usedTemperature: data.used_temperature,
            };
          } catch (err) {
            const errMsg = err?.message || "Unknown error";
            dispatch({
              type: DETAIL_ACTIONS.SET_ANN_ERROR,
              payload: `ANN failed for set "${setName}": ${errMsg}`,
            });
            return {
              setName,
              method: "ANN-PyTorch",
              gyroBias: { x: null, y: null, z: null },
              accBias: { x: null, y: null, z: null },
              gyroMisalignment: [
                [1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              accMisalignment: [
                [1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              error: errMsg,
            };
          }
        })
      );
      dispatch({ type: DETAIL_ACTIONS.SET_OUTPUT_DATA, payload: allComputedOutputs });
      dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_OUTPUT_SET, payload: 0 });
    } catch (err) {
      dispatch({
        type: DETAIL_ACTIONS.SET_ANN_ERROR,
        payload: "Recompute failed: " + (err.message || "Unknown error"),
      });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.SET_ANN_LOADING, payload: false });
    }
  };

  const handleImportSet = async () => {
    if (!importSetFiles.length) {
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload: "X Please select the set folder(s) or files first.",
      });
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
      dispatch({
        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
        payload: "X No .txt files found in the selection.",
      });
      return;
    }
    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "⏳ Parsing files…" });
    const parsed = await Promise.all(txtFiles.map(parseSetFile));

    // -- GROUP FILES INTO SETS BY FOLDER ------------------------
    // Files with webkitRelativePath like "set1/gx.txt" → group by parent folder name.
    // Flat files (no folder structure) → all treated as one set named "Set".
    // Build a map from relativePath → raw File object so we can upload later
    const rawFileMap = new Map();
    txtFiles.forEach((f) => rawFileMap.set(f.webkitRelativePath || f.name, f));

    const setMap = new Map();
    parsed.forEach((fileData) => {
      const relPath = fileData.relativePath;
      const parts = relPath.split(/[/\\]/);
      const setLabel = parts.length >= 2 ? parts[parts.length - 2] : "Set";
      if (!setMap.has(setLabel)) setMap.set(setLabel, { parsedFiles: [], rawFiles: [] });
      setMap.get(setLabel).parsedFiles.push(fileData);
      const rawFile = rawFileMap.get(relPath);
      if (rawFile) setMap.get(setLabel).rawFiles.push(rawFile);
    });

    // Build sorted grouped structure: [{ setName, files: [...], rawFiles: [...] }]
    const groupedSets = Array.from(setMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([setName, { parsedFiles, rawFiles }]) => ({ setName, files: parsedFiles, rawFiles }));

    // -- COMPUTE OUTPUT PER SET via PyTorch ANN (ML Service) ------
    // Build one readings array per set from the parsed CSV/TSV rows,
    // then POST to the backend which forwards to the Python ANN service.
    dispatch({ type: DETAIL_ACTIONS.SET_ANN_LOADING, payload: true });
    dispatch({ type: DETAIL_ACTIONS.SET_ANN_ERROR, payload: null });

    // Helper: convert fileData rows → sensor readings objects
    // Temperature is optional — included only if the file has a temp column.
    // -- UNIVERSAL FILE → READINGS CONVERTER ----------------------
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
    // ------------------------------------------------------------------------

    // Map a normalised header token to an internal axis key
    const HEADER_TO_KEY = {
      gx: "gyroX",
      gy: "gyroY",
      gz: "gyroZ",
      ax: "accX",
      ay: "accY",
      az: "accZ",
      gt: "temp",
      at: "accTemp",
      gyro_x: "gyroX",
      gyro_y: "gyroY",
      gyro_z: "gyroZ",
      acc_x: "accX",
      acc_y: "accY",
      acc_z: "accZ",
    };

    // Given a header row, return the axis key that ALL data columns map to
    // (used for Format B where every data column is the same axis)
    const detectSingleAxisKey = (headers) => {
      // headers[0] = "Rates" or similar — skip it
      // Check if all data headers are the same token
      const dataHeaders = headers.slice(1).map((h) => h.toLowerCase().trim());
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
      const valid = arr.map(parseFloat).filter((v) => !isNaN(v));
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

        // -- Detect format from headers ---------------------------
        const singleAxisKey = detectSingleAxisKey(headers);
        const multiAxisMap = !singleAxisKey ? detectMultiAxisMap(headers) : null;

        // -- FORMAT A: multi-axis all-in-one file -----------------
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

        // -- FORMAT B: single-axis multi-run (repeated same header) -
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

        // -- FORMAT C: single-axis single-run OR filename-based match -
        // Try to infer axis from filename
        const fname = fileData.fileName
          .toLowerCase()
          .replace(/\.txt$/, "")
          .replace(/[^a-z0-9]/g, "_");
        let fnameKey = null;
        for (const [pattern, key] of Object.entries(HEADER_TO_KEY)) {
          // Match filename tokens like "ax", "gx", "gyro_x", "acc_y" etc.
          if (
            fname === pattern ||
            fname.startsWith(pattern + "_") ||
            fname.endsWith("_" + pattern) ||
            fname.includes("_" + pattern + "_")
          ) {
            fnameKey = key;
            break;
          }
        }
        const axisKey =
          fnameKey || (headers[1] ? HEADER_TO_KEY[headers[1].toLowerCase().trim()] : null);

        if (axisKey) {
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            // Average all data columns if multiple, else use col 1
            const dataVals = row
              .slice(1)
              .map(parseFloat)
              .filter((v) => !isNaN(v));
            const avg = dataVals.length
              ? dataVals.reduce((s, v) => s + v, 0) / dataVals.length
              : null;
            mergeEntry(rate, axisKey, avg);
            // Check for temp columns if this is a multi-column file
            if (row.length > 7) {
              const t = parseFloat(row[7]);
              if (!isNaN(t) && t !== 0) mergeEntry(rate, "temp", t);
            }
            if (row.length > 8) {
              const t = parseFloat(row[8]);
              if (!isNaN(t) && t !== 0) mergeEntry(rate, "accTemp", t);
            }
          });
        } else {
          // Last-resort: assign columns positionally as GX GY GZ AX AY AZ
          const colKeys = ["gyroX", "gyroY", "gyroZ", "accX", "accY", "accZ"];
          rows.forEach((row) => {
            const rate = parseFloat(row[0]);
            if (isNaN(rate)) return;
            for (let c = 1; c < Math.min(row.length, 7); c++) {
              const v = parseFloat(row[c]);
              if (!isNaN(v)) mergeEntry(rate, colKeys[c - 1], v);
            }
            if (row.length > 7) {
              const t = parseFloat(row[7]);
              if (!isNaN(t) && t !== 0) mergeEntry(rate, "temp", t);
            }
            if (row.length > 8) {
              const t = parseFloat(row[8]);
              if (!isNaN(t) && t !== 0) mergeEntry(rate, "accTemp", t);
            }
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
              gyroBias: data.gyroBias,
              accBias: data.accBias,
              gyroMisalignment: data.gyroMisalignment,
              accMisalignment: data.accMisalignment,
              method: data.method,
              trainingLoss: data.training_loss,
              epochsTrained: data.epochs_trained,
              usedTemperature: data.used_temperature,
            };
          } catch (err) {
            const errMsg = err?.message || "Unknown error";
            dispatch({
              type: DETAIL_ACTIONS.SET_ANN_ERROR,
              payload: `ANN failed for set "${setName}": ${errMsg}`,
            });
            return {
              setName,
              method: "ANN-PyTorch",
              gyroBias: { x: null, y: null, z: null },
              accBias: { x: null, y: null, z: null },
              gyroMisalignment: [
                [1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              accMisalignment: [
                [1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              error: errMsg,
            };
          }
        })
      );
      dispatch({ type: DETAIL_ACTIONS.SET_OUTPUT_DATA, payload: allComputedOutputs });
      dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_OUTPUT_SET, payload: 0 });
    } catch (err) {
      dispatch({
        type: DETAIL_ACTIONS.SET_ANN_ERROR,
        payload: "ANN computation failed: " + (err.message || "Unknown error"),
      });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.SET_ANN_LOADING, payload: false });
    }
    // ------------------------------------------------------------

    dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_DATA, payload: groupedSets });
    dispatch({
      type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
      payload: `OK Loaded ${groupedSets.length} set(s) with ${parsed.length} file(s) total. All data displayed below.`,
    });
  };

  // -- SAVE CALIBRATION TO DB -----------------------------------
  // Saves ONLY gyro/acc bias + misalignment matrices to DB — does NOT log calibration history
  const handleSaveCalibration = async () => {
    if (!outputData || outputData.length === 0) {
      dispatch({
        type: DETAIL_ACTIONS.SET_SAVE_CAL_MSG,
        payload: {
          text: "No output data to save. Please import and compute calibration sets first.",
          ok: false,
        },
      });
      return;
    }
    dispatch({
      type: DETAIL_ACTIONS.SET_SAVE_CAL_MSG,
      payload: { text: "Saving output data...", ok: false },
    });
    try {
      await insService.saveOutput(id, outputData);
      await silentRefresh();
      dispatch({
        type: DETAIL_ACTIONS.SET_SAVE_CAL_MSG,
        payload: { text: "✓ Output data (Gyro/Acc Bias & Matrices) saved to database.", ok: true },
      });
    } catch (err) {
      dispatch({
        type: DETAIL_ACTIONS.SET_SAVE_CAL_MSG,
        payload: {
          text: "Failed to save output: " + (err?.response?.data?.message || err.message),
          ok: false,
        },
      });
    }
    setTimeout(
      () => dispatch({ type: DETAIL_ACTIONS.SET_SAVE_CAL_MSG, payload: { text: "", ok: false } }),
      5000
    );
  };

  // -- DELETE INS ---------------------------------------------
  const handleDeleteINS = async () => {
    dispatch({ type: DETAIL_ACTIONS.DELETE_START });
    try {
      await insService.delete(id);
      navigate("/ins");
    } catch (err) {
      dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "X Failed to delete INS" });
      dispatch({ type: DETAIL_ACTIONS.CANCEL_DELETE });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.DELETE_ERROR });
    }
  };

  // -- DOWNLOAD PDF (uses savedOutputData + calibrationHistory from DB) -----------
  const handleDownloadPDF = async () => {
    if (!ins) return;
    dispatch({ type: DETAIL_ACTIONS.SET_PDF_LOADING, payload: true });
    try {
      const sets = ins.sets || [];
      const history = ins.calibrationHistory || [];
      const dbOutput = ins.savedOutputData || [];
      const reportDate = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
      const pdfOutput = dbOutput.length > 0 ? dbOutput : outputData;

      // DC-DC and IMU — use dcdcSerialNo (the serial) and imu field from INS record
      const dcdcDisplay = [ins.dcdcSerialNo, ins.dcdcConverter].filter(Boolean).join(" — ") || "—";
      const imuDisplay = ins.imu || "—";

      const infoRow = (label, value) =>
        `<tr>
           <td style="padding:8px 16px;font-size:12px;font-weight:700;color:#1e3a5f;white-space:nowrap;vertical-align:top;width:200px;border-bottom:1px solid #f1f5f9;background:#f8fafc">${label}</td>
           <td style="padding:8px 16px;font-size:12px;color:#374151;vertical-align:top;border-bottom:1px solid #f1f5f9">${value || "—"}</td>
         </tr>`;

      const fmt8 = (v) => (v !== null && v !== undefined ? Number(v).toFixed(8) : "N/A");

      const biasTable = (gyro, acc) => {
        if (!gyro && !acc)
          return `<p style="font-size:12px;color:#94a3b8;font-style:italic;margin:6px 0">No bias data available.</p>`;
        const axes = ["x", "y", "z"];
        const rows = axes
          .map(
            (ax) => `
          <tr>
            <td style="border:1px solid #e2e8f0;padding:7px 14px;font-size:12px;font-weight:700;color:#1e3a5f;background:#f8fafc;text-align:center;text-transform:uppercase">${ax}</td>
            <td style="border:1px solid #e2e8f0;padding:7px 14px;font-size:12px;font-family:monospace;text-align:center;color:#1d4ed8">${gyro ? fmt8(gyro[ax]) : "—"}</td>
            <td style="border:1px solid #e2e8f0;padding:7px 14px;font-size:12px;font-family:monospace;text-align:center;color:#15803d">${acc ? fmt8(acc[ax]) : "—"}</td>
          </tr>`
          )
          .join("");
        return `<table style="border-collapse:collapse;width:100%;margin-top:8px">
          <thead><tr>
            <th style="border:1px solid #e2e8f0;padding:8px 14px;background:#1e3a5f;color:#fff;font-size:12px;text-align:center">Axis</th>
            <th style="border:1px solid #e2e8f0;padding:8px 14px;background:#1e3a5f;color:#fff;font-size:12px;text-align:center">Gyro Bias</th>
            <th style="border:1px solid #e2e8f0;padding:8px 14px;background:#1e3a5f;color:#fff;font-size:12px;text-align:center">Acc Bias</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
      };

      const matrixBlock = (matrix, label, color) => {
        if (!matrix || !Array.isArray(matrix)) return "";
        const AL = ["X", "Y", "Z"];
        const hdr = AL.map(
          (l) =>
            `<th style="border:1px solid #e2e8f0;padding:7px 14px;background:#1e3a5f;color:#fff;font-size:11px;text-align:center">${l}</th>`
        ).join("");
        const rowsHtml = matrix
          .map(
            (rv, i) =>
              `<tr>
            <td style="border:1px solid #e2e8f0;padding:7px 14px;background:#1e3a5f;color:#fff;font-size:11px;font-weight:700;text-align:center">${AL[i]}</td>
            ${rv.map((c, j) => `<td style="border:1px solid #e2e8f0;padding:7px 14px;font-size:11px;font-family:monospace;text-align:center;${i === j ? `background:#eff6ff;font-weight:700;color:${color}` : "color:#374151"}">${i === j ? (1).toFixed(8) : (typeof c === "number" ? c.toFixed(8) : "N/A")}</td>`).join("")}
          </tr>`
          )
          .join("");
        return `<div style="margin-bottom:18px;flex:1;min-width:260px">
          <p style="font-size:11px;font-weight:700;color:#64748b;margin:0 0 6px 0;text-transform:uppercase;letter-spacing:0.06em">${label}</p>
          <table style="border-collapse:collapse;width:100%">
            <thead><tr><th style="border:1px solid #e2e8f0;padding:7px 14px;background:#1e3a5f;color:#fff;font-size:11px"></th>${hdr}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
      };

      // Calibration history
      const historySection =
        history.length === 0
          ? `<p style="font-size:13px;color:#94a3b8;font-style:italic;margin:8px 0">No calibration history recorded.</p>`
          : `<table style="border-collapse:collapse;width:100%;margin-top:10px">
            <thead><tr>
              <th style="border:1px solid #e2e8f0;padding:9px 16px;background:#1e3a5f;color:#fff;font-size:12px;text-align:center;width:50px">#</th>
              <th style="border:1px solid #e2e8f0;padding:9px 16px;background:#1e3a5f;color:#fff;font-size:12px;text-align:left">Date</th>
              <th style="border:1px solid #e2e8f0;padding:9px 16px;background:#1e3a5f;color:#fff;font-size:12px;text-align:left">Calibrated By</th>
            </tr></thead>
            <tbody>${history
              .map(
                (h, i) => `
              <tr style="background:${i % 2 === 0 ? "#fff" : "#f8fafc"}">
                <td style="border:1px solid #e2e8f0;padding:8px 16px;font-size:12px;color:#94a3b8;text-align:center">${i + 1}</td>
                <td style="border:1px solid #e2e8f0;padding:8px 16px;font-size:12px;font-weight:600;color:#1e3a5f">${new Date(h.calibratedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}</td>
                <td style="border:1px solid #e2e8f0;padding:8px 16px;font-size:12px;color:#111">${h.calibratedByName || "—"}</td>
              </tr>`
              )
              .join("")}
            </tbody>
          </table>`;

      // Per-set sections — each set = its own .page div
      const setSections =
        sets.length === 0
          ? `<div class="page"><p style="font-size:13px;color:#94a3b8;font-style:italic">No calibration sets found.</p></div>`
          : sets
              .map((set, idx) => {
                const setOut = pdfOutput.find((o) => o.setName === set.setName);
                return `
            <div class="page">
              <!-- Set header -->
              <div style="background:#1e3a5f;color:#fff;padding:14px 20px;border-radius:8px;margin-bottom:18px;display:flex;align-items:center;gap:14px">
                <div style="background:#2563eb;border-radius:50%;width:30px;height:30px;min-width:30px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff">${idx + 1}</div>
                <div>
                  <div style="font-size:15px;font-weight:700;color:#fff">${set.setName}</div>
                  <div style="font-size:10px;color:#bfdbfe;margin-top:2px">Calibration Set ${idx + 1} of ${sets.length} &nbsp;&middot;&nbsp; ${ins.serialNumber}</div>
                </div>
              </div>

              ${
                setOut
                  ? `
                <!-- Bias Values -->
                <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;margin-bottom:18px">
                  <div style="background:#1e3a5f;padding:8px 16px">
                    <span style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;letter-spacing:0.07em">Bias Values</span>
                  </div>
                  <div style="padding:12px 16px">
                    ${biasTable(setOut.gyroBias, setOut.accBias)}
                  </div>
                </div>

                <!-- Misalignment Matrices -->
                <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;margin-bottom:14px">
                  <div style="background:#1e3a5f;padding:8px 16px">
                    <span style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;letter-spacing:0.07em">Misalignment Matrices</span>
                  </div>
                  <div style="padding:14px 16px">
                    <div style="display:flex;gap:20px;flex-wrap:wrap">
                      ${matrixBlock(setOut.gyroMisalignment, "Gyro Misalignment Matrix", "#1d4ed8")}
                      ${matrixBlock(setOut.accMisalignment, "Acc Misalignment Matrix", "#15803d")}
                    </div>
                  </div>
                </div>

                ${
                  setOut.method
                    ? `
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px 16px">
                  <span style="font-size:11px;color:#64748b">
                    Method: <strong style="color:#1e3a5f">${setOut.method}</strong>
                    ${setOut.trainingLoss != null ? `&nbsp;&middot;&nbsp; Training Loss: <strong style="color:#1e3a5f">${Number(setOut.trainingLoss).toExponential(4)}</strong>` : ""}
                    ${setOut.epochsTrained != null ? `&nbsp;&middot;&nbsp; Epochs: <strong style="color:#1e3a5f">${setOut.epochsTrained}</strong>` : ""}
                  </span>
                </div>`
                    : ""
                }

              `
                  : `
                <div style="padding:28px;text-align:center;background:#f8fafc;border-radius:6px;border:2px dashed #e2e8f0">
                  <p style="font-size:13px;color:#94a3b8;margin:0;font-style:italic">No output saved for this set.<br>Import files, compute, then save calibration to populate data.</p>
                </div>
              `
              }
            </div>`;
              })
              .join("");

      const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>INS Calibration Report — ${ins.serialNumber}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, sans-serif;
      color: #111;
      background: #e5e7eb;
      font-size: 13px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .page {
      width: 210mm;
      margin: 12px auto;
      background: #fff;
      padding: 18mm 20mm 18mm 20mm;
      box-shadow: 0 2px 16px rgba(0,0,0,0.12);
      page-break-after: always;
      page-break-inside: avoid;
    }
    .page:last-child {
      page-break-after: auto;
    }
    @media print {
      html, body {
        background: #fff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .page {
        width: 100%;
        margin: 0;
        padding: 14mm 16mm;
        box-shadow: none;
        page-break-after: always;
        page-break-inside: avoid;
      }
      .page:last-child {
        page-break-after: auto;
      }
      /* Force all background colors to print */
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
      }
    }
    @page { margin: 14mm 16mm; size: A4; }
    table { border-collapse: collapse; width: 100%; }
    th, td { font-size: 12px; }
  </style>
</head>
<body>

  <!-- ══ PAGE 1: Cover + Info + History ══════════════════════ -->
  <div class="page">

    <!-- Header -->
    <div style="background:#1e3a5f;padding:18px 22px;border-radius:8px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-start">
      <div>
        <div style="font-size:10px;color:#93c5fd;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:5px">Inertial Navigation System</div>
        <div style="font-size:22px;font-weight:700;color:#fff;margin-bottom:3px">INS Calibration Report</div>
        <div style="font-size:14px;color:#bfdbfe;font-weight:600">${ins.serialNumber}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:9px;color:#93c5fd;letter-spacing:0.08em;text-transform:uppercase">Report Generated</div>
        <div style="font-size:13px;font-weight:700;color:#fff;margin-top:3px">${reportDate}</div>
      </div>
    </div>

    <!-- Basic Information -->
    <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;margin-bottom:16px">
      <div style="background:#1e3a5f;padding:8px 16px">
        <span style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;letter-spacing:0.07em">Basic Information</span>
      </div>
      <table style="width:100%"><tbody>
        ${infoRow("INS Serial Number", ins.serialNumber)}
        ${infoRow("Scenario", ins.scenario || "Not specified")}
        ${infoRow("DC-DC Converter", dcdcDisplay)}
        ${infoRow("IMU", imuDisplay)}
        ${infoRow("Created Date", new Date(ins.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }))}
        ${infoRow("Total Calibration Sets", sets.length)}
      </tbody></table>
    </div>

    <!-- Calibration History -->
    <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden">
      <div style="background:#1e3a5f;padding:8px 16px">
        <span style="font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;letter-spacing:0.07em">Calibration History</span>
      </div>
      <div style="padding:12px 16px">
        ${historySection}
      </div>
    </div>

  </div>

  <!-- ══ SET PAGES (one per set) ═════════════════════════════ -->
  ${setSections}

</body>
</html>`;

      const win = window.open("", "_blank");
      if (!win) {
        dispatch({
          type: DETAIL_ACTIONS.SET_MSG,
          payload: "X Popup blocked — please allow popups in your browser to download PDF.",
        });
        return;
      }
      win.document.write(html);
      win.document.close();
      win.focus();
      // Wait for all content (fonts, styles) to fully load before printing
      win.onload = () => {
        setTimeout(() => {
          win.print();
          // Close the window after printing/saving
          win.onafterprint = () => {
            win.close();
          };
        }, 500);
      };
      // Fallback in case onload doesn't fire (some browsers)
      setTimeout(() => {
        if (!win.closed) {
          win.print();
          win.onafterprint = () => {
            win.close();
          };
        }
      }, 1200);
    } catch (err) {
      dispatch({
        type: DETAIL_ACTIONS.SET_MSG,
        payload: "X Failed to generate PDF. Please try again.",
      });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.SET_PDF_LOADING, payload: false });
    }
  };

  // -- CUSTOM GRAPH: axis role toggle -------------------------
  // eslint-disable-next-line no-unused-vars
  const cycleAxisRole = (no) => {
    const newConfigs = (axisConfigs || []).map((a) => {
      if (a.no !== no) return a;
      const next = a.role === null ? "X" : a.role === "X" ? "Y" : null;
      return { ...a, role: next };
    });
    dispatch({ type: DETAIL_ACTIONS.SET_AXIS_CONFIGS, payload: newConfigs });
  };

  // -- NAVIGATION ---------------------------------------------
  const handleLogout = () => {
    clearToken();
    navigate("/");
  };
  const handleModuleClick = (mod) => {
    if (mod === "ins") return;
    if (mod === "dcdc") {
      navigate("/dcdc");
      return;
    }
    if (mod === "imu") {
      navigate("/imu");
      return;
    }
    if (mod === "calibration") {
      navigate("/calibration");
      return;
    }
    if (mod === "approvals") {
      navigate("/admin", { state: { module: "approvals" } });
      return;
    }
    if (mod === "users") {
      navigate("/admin", { state: { module: "users" } });
      return;
    }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // -- LOADING / ERROR ----------------------------------------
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
        <Sidebar activeModule="ins" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-auto md:ml-64">
          {/* PAGE HEADER */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
            <div>
              <button
                onClick={() => navigate("/ins")}
                className="text-blue-900 text-sm hover:underline mb-1 block"
              >
                ← Back to INS List
              </button>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900">{ins.serialNumber}</h2>
              <p className="text-gray-500 text-sm mt-1">
                Scenario: {ins.scenario || "Not specified"}
              </p>
              {ins.dcdcConverter && (
                <p className="text-gray-400 text-xs mt-0.5">
                  DC-DC: {ins.dcdcConverter} &nbsp;|&nbsp; IMU: {ins.imu || "—"}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleDownloadPDF}
                disabled={pdfLoading}
                className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition text-sm font-semibold flex items-center gap-1 disabled:opacity-50"
              >
                {pdfLoading ? "⏳" : "📄"} Download PDF
              </button>
              <button
                onClick={() => dispatch({ type: DETAIL_ACTIONS.CONFIRM_DELETE })}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition text-sm font-semibold flex items-center gap-1"
              >
                🗑️ Delete INS
              </button>
              <button
                onClick={() => {
                  dispatch({ type: DETAIL_ACTIONS.SET_SHOW_IMPORT_SET, payload: true });
                  dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_TAB, payload: "table" });
                }}
                className="bg-purple-700 text-white px-4 py-2 rounded-lg hover:bg-purple-800 transition text-sm font-semibold flex items-center gap-1"
              >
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
                Import a folder containing calibration files to create sets. Each subfolder becomes
                one set.
              </p>
              <button
                onClick={() => {
                  dispatch({ type: DETAIL_ACTIONS.SET_SHOW_IMPORT_SET, payload: true });
                  dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_TAB, payload: "table" });
                }}
                className="bg-purple-700 text-white px-5 py-2.5 rounded-lg hover:bg-purple-800 transition text-sm font-semibold inline-flex items-center gap-2"
              >
                📂 Import Calibration Set
              </button>
            </div>
          )}

          {/* VIEW TAB SWITCHER */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <button
              onClick={() => dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_TAB, payload: "table" })}
              className={
                "px-4 py-2 rounded-lg text-sm font-semibold transition " +
                (activeTab === "table"
                  ? "bg-blue-900 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-200")
              }
            >
              📋 Data Table
            </button>
            <button
              onClick={() => dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_TAB, payload: "output" })}
              className={
                "px-4 py-2 rounded-lg text-sm font-semibold transition " +
                (activeTab === "output"
                  ? "bg-blue-900 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-200")
              }
            >
              📊 Output
            </button>
          </div>

          {/* GENERAL MESSAGE */}
          {msg && (
            <div
              className={
                "p-3 rounded-lg mb-4 text-sm font-medium " +
                (msg.includes("OK") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")
              }
            >
              {msg}
            </div>
          )}

          {/* UPLOAD MESSAGE */}
          {uploadMsg && (
            <div
              className={
                "p-3 rounded-lg mb-4 text-sm font-medium " +
                (uploadMsg.includes("OK")
                  ? "bg-green-50 text-green-700 border border-green-200"
                  : uploadMsg.includes("!️")
                    ? "bg-yellow-50 text-yellow-700 border border-yellow-200"
                    : "bg-red-50 text-red-600 border border-red-200")
              }
            >
              {uploadMsg}
            </div>
          )}

          {/* -- IMPORT CALIBRATION SET PANEL ------------------- */}
          {activeTab === "table" && (
            <div className="mb-4">
              <button
                onClick={() => {
                  dispatch({
                    type: DETAIL_ACTIONS.SET_SHOW_IMPORT_SET,
                    payload: !showImportSetPanel,
                  });
                  dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" });
                  dispatch({ type: DETAIL_ACTIONS.SET_EXPANDED_FILE_KEY, payload: null });
                }}
                className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold"
              >
                <span>📂</span>
                {showImportSetPanel
                  ? "Hide Set Import"
                  : importSetData.length > 0
                    ? `Import Calibration Set (${importSetData.length} set${importSetData.length > 1 ? "s" : ""} loaded)`
                    : "Import Calibration Set"}
              </button>

              {showImportSetPanel && (
                <div className="mt-3 bg-white border border-indigo-100 rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-gray-800 mb-1">Import Calibration Sets</h4>
                  <p className="text-sm text-gray-500 mb-1">
                    Select a <strong>parent folder</strong> containing multiple set subfolders (e.g.{" "}
                    <code className="bg-gray-100 px-1 rounded text-xs">set1/</code>,{" "}
                    <code className="bg-gray-100 px-1 rounded text-xs">set2/</code>…), or select
                    individual <code className="bg-gray-100 px-1 rounded text-xs">.txt</code> files
                    directly.
                  </p>
                  <p className="text-xs text-indigo-500 mb-4 font-medium">
                    📌 Each subfolder = one set. Files named{" "}
                    <code className="bg-gray-100 px-1 rounded text-xs">gx.txt</code>,{" "}
                    <code className="bg-gray-100 px-1 rounded text-xs">gy.txt</code>,{" "}
                    <code className="bg-gray-100 px-1 rounded text-xs">gz.txt</code>,{" "}
                    <code className="bg-gray-100 px-1 rounded text-xs">ax.txt</code>, etc. All sets
                    are displayed simultaneously.
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={handleSelectParentFolder}
                      className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700"
                    >
                      <span>📂</span> Select Parent Folder
                    </button>
                    <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                      <span>📄</span> Select .txt Files
                      <input
                        ref={importSetRef}
                        type="file"
                        multiple
                        accept=".txt"
                        onChange={handleImportSetSelect}
                        className="hidden"
                      />
                    </label>
                    {importSetFiles.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-green-600 font-medium">
                          ✓ {importSetFiles.length} file(s) selected
                        </span>
                        <button
                          onClick={() => {
                            dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_FILES, payload: [] });
                            if (importSetRef.current) importSetRef.current.value = "";
                            dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" });
                            dispatch({ type: DETAIL_ACTIONS.SET_EXPANDED_FILE_KEY, payload: null });
                          }}
                          className="text-gray-400 hover:text-red-500 text-xs"
                        >
                          ✕ Clear
                        </button>
                      </div>
                    )}
                    <button
                      onClick={handleImportSet}
                      disabled={!importSetFiles.length}
                      className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold disabled:opacity-40 flex items-center gap-2"
                    >
                      📥 Import &amp; Show All Sets
                    </button>
                  </div>

                  {/* In-UI folder import confirmation (replaces browser native upload dialog) */}
                  {pendingFolderFiles && (
                    <div className="mt-3 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5">
                      <span className="text-sm text-blue-800 font-medium">
                        📂 Import <strong>{pendingFolderFiles.files.length}</strong> file(s) from
                        &ldquo;<strong>{pendingFolderFiles.folderName}</strong>&rdquo;?
                      </span>
                      <button
                        onClick={handleConfirmFolderImport}
                        className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 font-semibold transition"
                      >
                        Yes, Import
                      </button>
                      <button
                        onClick={handleCancelFolderImport}
                        className="text-sm text-gray-500 hover:text-gray-700 font-medium transition"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {importSetMsg && importSetMsg !== "__CONFIRM_CLEAR__" && (
                    <div
                      className={
                        "mt-3 p-3 rounded-lg text-sm font-medium " +
                        (importSetMsg.includes("OK")
                          ? "bg-green-50 text-green-700 border border-green-200"
                          : importSetMsg.includes("⏳")
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-red-50 text-red-600 border border-red-200")
                      }
                    >
                      {importSetMsg}
                    </div>
                  )}

                  {/* -- GROUPED SET DATA TABLES -- */}
                  {importSetData.length > 0 && (
                    <div className="mt-5">
                      {/* Set selector tabs */}
                      <div className="flex gap-2 flex-wrap mb-4">
                        {importSetData.map((group, gi) => (
                          <button
                            key={gi}
                            onClick={() =>
                              dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_IMPORT_SET, payload: gi })
                            }
                            className={
                              "px-4 py-1.5 rounded-full text-sm font-semibold transition " +
                              (activeImportSet === gi
                                ? "bg-blue-900 text-white shadow"
                                : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")
                            }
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
                                <span className="font-bold tracking-wide text-sm">
                                  {group.setName}
                                </span>
                                <span className="text-xs text-blue-300">
                                  {group.files.length} file(s)
                                </span>
                                {group.setName in (savedSets || {}) && (
                                  <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-semibold">
                                    ✓ Saved
                                  </span>
                                )}
                              </div>
                              <button
                                onClick={() => handleSaveSet(group.setName)}
                                className={
                                  "px-3 py-1 rounded-lg text-xs font-bold transition " +
                                  (group.setName in (savedSets || {})
                                    ? "bg-green-400 text-white cursor-default"
                                    : "bg-white text-blue-900 hover:bg-blue-50")
                                }
                              >
                                {group.setName in (savedSets || {}) ? "✓ Saved" : "💾 Save"}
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
                                        <span className="font-semibold text-sm text-gray-800 tracking-wide">
                                          {fileData.fileName}
                                        </span>
                                        <span className="text-xs text-gray-400">
                                          {fileData.rows.length} row(s)
                                        </span>
                                      </div>
                                      <button
                                        onClick={() =>
                                          dispatch({
                                            type: DETAIL_ACTIONS.SET_EXPANDED_FILE_KEY,
                                            payload: isExpanded ? null : key,
                                          })
                                        }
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
                                          <p className="text-gray-400 text-sm py-2">
                                            No data found in this file.
                                          </p>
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
                                                        (hi === 0
                                                          ? "bg-blue-900 text-white sticky left-0 z-10"
                                                          : "bg-indigo-700 text-white")
                                                      }
                                                    >
                                                      {h}
                                                    </th>
                                                  ))}
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {fileData.rows.map((row, ri) => (
                                                  <tr
                                                    key={ri}
                                                    className={
                                                      "border-b transition " +
                                                      (ri % 2 === 0
                                                        ? "bg-white hover:bg-indigo-50"
                                                        : "bg-gray-50 hover:bg-indigo-50")
                                                    }
                                                  >
                                                    {row.map((cell, ci) => (
                                                      <td
                                                        key={ci}
                                                        className={
                                                          "px-4 py-1.5 text-center border-r text-xs " +
                                                          (ci === 0
                                                            ? "font-bold text-blue-900 bg-blue-50 sticky left-0 z-10"
                                                            : "text-gray-700")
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

          {/* -- SAVED CALIBRATION SETS (always visible when data exists) -- */}
          {activeTab === "table" && importSetData.length > 0 && !showImportSetPanel && (
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-3">
                <h3 className="text-base font-bold text-blue-900">📁 Calibration Sets</h3>
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-semibold">
                  {importSetData.length} set(s) loaded
                </span>
                {importSetMsg === "__CONFIRM_CLEAR__" ? (
                  <div className="ml-auto flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                    <span className="text-xs text-red-700 font-medium">
                      Clear all calibration sets?
                    </span>
                    <button
                      onClick={() => {
                        dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_DATA, payload: [] });
                        dispatch({ type: DETAIL_ACTIONS.SET_OUTPUT_DATA, payload: [] });
                        dispatch({ type: DETAIL_ACTIONS.SET_SAVED_SETS, payload: {} });
                        localStorage.removeItem(`ins_setData_${id}`);
                        localStorage.removeItem(`ins_outputData_${id}`);
                        localStorage.removeItem(`ins_savedSets_${id}`);
                        dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" });
                      }}
                      className="text-xs bg-red-600 text-white px-2 py-0.5 rounded hover:bg-red-700 font-semibold transition"
                    >
                      Yes, Clear
                    </button>
                    <button
                      onClick={() =>
                        dispatch({ type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG, payload: "" })
                      }
                      className="text-xs text-gray-500 hover:text-gray-700 font-medium transition"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() =>
                      dispatch({
                        type: DETAIL_ACTIONS.SET_IMPORT_SET_MSG,
                        payload: "__CONFIRM_CLEAR__",
                      })
                    }
                    className="ml-auto text-xs text-red-400 hover:text-red-600 font-medium transition"
                  >
                    🗑 Clear All
                  </button>
                )}
              </div>
              <div className="space-y-4">
                {/* Set selector tabs */}
                <div className="flex gap-2 flex-wrap">
                  {importSetData.map((group, gi) => (
                    <button
                      key={gi}
                      onClick={() =>
                        dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_IMPORT_SET, payload: gi })
                      }
                      className={
                        "px-4 py-1.5 rounded-full text-sm font-semibold transition " +
                        (activeImportSet === gi
                          ? "bg-blue-900 text-white shadow"
                          : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")
                      }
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
                          <span className="text-xs text-blue-300">
                            {group.files.length} file(s)
                          </span>
                          {group.setName in (savedSets || {}) && (
                            <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-semibold">
                              ✓ Saved
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleSaveSet(group.setName)}
                          className={
                            "px-3 py-1 rounded-lg text-xs font-bold transition " +
                            (group.setName in (savedSets || {})
                              ? "bg-green-400 text-white cursor-default"
                              : "bg-white text-blue-900 hover:bg-blue-50")
                          }
                        >
                          {group.setName in (savedSets || {}) ? "✓ Saved" : "💾 Save"}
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
                                  <span className="font-semibold text-sm text-gray-800 tracking-wide">
                                    {fileData.fileName}
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    {fileData.rows.length} row(s)
                                  </span>
                                </div>
                                <button
                                  onClick={() =>
                                    dispatch({
                                      type: DETAIL_ACTIONS.SET_EXPANDED_FILE_KEY,
                                      payload: isExpanded ? null : key,
                                    })
                                  }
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
                                    <p className="text-gray-400 text-sm py-2">
                                      No data found in this file.
                                    </p>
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
                                                  (hi === 0
                                                    ? "bg-blue-900 text-white sticky left-0 z-10"
                                                    : "bg-indigo-700 text-white")
                                                }
                                              >
                                                {h}
                                              </th>
                                            ))}
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {fileData.rows.map((row, ri) => (
                                            <tr
                                              key={ri}
                                              className={
                                                "border-b transition " +
                                                (ri % 2 === 0
                                                  ? "bg-white hover:bg-indigo-50"
                                                  : "bg-gray-50 hover:bg-indigo-50")
                                              }
                                            >
                                              {row.map((cell, ci) => (
                                                <td
                                                  key={ci}
                                                  className={
                                                    "px-4 py-1.5 text-center border-r text-xs " +
                                                    (ci === 0
                                                      ? "font-bold text-blue-900 bg-blue-50 sticky left-0 z-10"
                                                      : "text-gray-700")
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
            </div>
          )}

          {/* -- OUTPUT TAB -------------------------------------- */}
          {activeTab === "output" && (
            <div className="space-y-6">
              {/* -- ANN STATUS BANNER -- */}
              {annLoading && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
                  <svg
                    className="animate-spin h-5 w-5 text-blue-600"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <div>
                    <p className="text-blue-700 font-semibold text-sm">
                      PyTorch ANN training in progress…
                    </p>
                    <p className="text-blue-500 text-xs">
                      Training neural networks on your calibration data ({200} epochs). This takes a
                      few seconds.
                    </p>
                  </div>
                </div>
              )}

              {/* -- RECOMPUTE + SAVE CALIBRATION BUTTONS -- */}
              {importSetData && importSetData.length > 0 && !annLoading && (
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <button
                    onClick={handleRecompute}
                    className="flex items-center gap-2 px-5 py-2 bg-blue-900 text-white rounded-full text-sm font-semibold hover:bg-blue-700 transition shadow"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h.582M20 20v-5h-.581M5.635 15A8 8 0 1118.364 9"
                      />
                    </svg>
                    Recompute ANN
                  </button>
                  <div className="flex flex-col items-end gap-1">
                    <button
                      onClick={handleSaveCalibration}
                      disabled={outputData.length === 0}
                      className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-full text-sm font-semibold hover:bg-green-700 transition shadow disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      💾 Save Output to DB
                    </button>
                    <span className="text-xs text-gray-400">
                      Saves Gyro/Acc Bias &amp; Misalignment Matrices to database
                    </span>
                  </div>
                </div>
              )}
              {/* Save Calibration inline message */}
              {saveCalMsg.text && (
                <div
                  className={`p-3 rounded-lg text-sm font-medium ${saveCalMsg.ok ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}
                >
                  {saveCalMsg.text}
                </div>
              )}

              {annError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-red-700 font-semibold text-sm">! ANN Computation Error</p>
                  <p className="text-red-500 text-xs mt-1">{annError}</p>
                  {importSetData && importSetData.length > 0 && (
                    <p className="text-red-400 text-xs mt-2">
                      Click <strong>Recompute ANN</strong> above to try again after ensuring the ML
                      service is running.
                    </p>
                  )}
                </div>
              )}

              {outputData.length === 0 && !annLoading ? (
                <div className="bg-white rounded-xl shadow p-10 text-center">
                  <div className="text-5xl mb-4">📂</div>
                  <p className="text-gray-500 font-medium">No output computed yet.</p>
                  <p className="text-gray-400 text-sm mt-1">
                    Go to the <strong>Data Table</strong> tab, import a calibration set, and the
                    output will appear here automatically.
                  </p>
                </div>
              ) : (
                <>
                  {/* -- SET SELECTOR TABS -- */}
                  {outputData.length > 1 && (
                    <div className="flex gap-2 flex-wrap">
                      {outputData.map((setOut, idx) => (
                        <button
                          key={setOut.setName}
                          onClick={() =>
                            dispatch({ type: DETAIL_ACTIONS.SET_ACTIVE_OUTPUT_SET, payload: idx })
                          }
                          className={
                            "px-5 py-2 rounded-full text-sm font-semibold transition " +
                            (activeOutputSet === idx
                              ? "bg-blue-900 text-white shadow"
                              : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50")
                          }
                        >
                          {setOut.setName}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* -- OUTPUT FOR SELECTED SET -- */}
                  {(() => {
                    const currentOutput = outputData[activeOutputSet];
                    if (!currentOutput) return null;
                    return (
                      <>
                        {/* -- ANN METADATA BADGE -- */}
                        {currentOutput.error ? (
                          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-2">
                            <p className="text-red-700 font-semibold text-sm">
                              ! ANN computation failed for this set — showing fallback zeros.
                            </p>
                            <p className="text-red-500 text-xs mt-1">{currentOutput.error}</p>
                            <p className="text-red-400 text-xs mt-1">
                              Use the <strong>Recompute ANN</strong> button above to retry.
                            </p>
                          </div>
                        ) : (
                          currentOutput.method && (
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
                              <span
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${currentOutput.usedTemperature ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-gray-500"}`}
                              >
                                🌡 Temp: {currentOutput.usedTemperature ? "used" : "not available"}
                              </span>
                            </div>
                          )
                        )}

                        {/* -- BIAS VALUES -- */}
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
                                <div
                                  key={label}
                                  className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3"
                                >
                                  <span className="text-sm font-semibold text-blue-900">
                                    {label}
                                  </span>
                                  <span className="text-sm font-mono text-gray-700">
                                    {value !== null ? (
                                      value.toFixed(6)
                                    ) : (
                                      <span className="text-gray-400 italic">N/A</span>
                                    )}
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
                                <div
                                  key={label}
                                  className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3"
                                >
                                  <span className="text-sm font-semibold text-blue-900">
                                    {label}
                                  </span>
                                  <span className="text-sm font-mono text-gray-700">
                                    {value !== null ? (
                                      value.toFixed(6)
                                    ) : (
                                      <span className="text-gray-400 italic">N/A</span>
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* -- MISALIGNMENT MATRICES -- */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Gyro Misalignment */}
                          {(() => {
                            const axisLabels = ["X", "Y", "Z"];
                            const m = currentOutput.gyroMisalignment;
                            return (
                              <div className="bg-white rounded-xl shadow overflow-hidden">
                                <div className="bg-blue-900 text-white px-5 py-3 flex items-center gap-2">
                                  <span className="text-lg">🔷</span>
                                  <span className="font-bold tracking-wide text-sm">
                                    Gyro Misalignment Matrix
                                  </span>
                                </div>
                                <div className="p-5">
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr>
                                          <th className="bg-blue-900 text-white px-3 py-2 text-center text-xs font-bold w-10"></th>
                                          {axisLabels.map((l) => (
                                            <th
                                              key={l}
                                              className="bg-blue-800 text-white px-4 py-2 text-center text-xs font-bold"
                                            >
                                              {l}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {m.map((rowVals, i) => (
                                          <tr key={i} className="border-b last:border-0">
                                            <td className="bg-blue-900 text-white px-3 py-3 text-center text-xs font-bold">
                                              {axisLabels[i]}
                                            </td>
                                            {rowVals.map((cell, j) => (
                                              <td
                                                key={j}
                                                className={
                                                  "px-4 py-3 text-center font-mono text-xs " +
                                                  (i === j
                                                    ? "bg-blue-50 font-bold text-blue-900"
                                                    : "text-gray-700 hover:bg-gray-50")
                                                }
                                              >
                                                {(i === j ? 1 : cell).toFixed(6)}
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  <p className="text-xs text-gray-400 mt-3 italic">
                                    Diagonal = scale factors &nbsp;|&nbsp; Off-diagonal = cross-axis
                                    ratios
                                  </p>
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
                                  <span className="font-bold tracking-wide text-sm">
                                    Acc Misalignment Matrix
                                  </span>
                                </div>
                                <div className="p-5">
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr>
                                          <th className="bg-blue-900 text-white px-3 py-2 text-center text-xs font-bold w-10"></th>
                                          {axisLabels.map((l) => (
                                            <th
                                              key={l}
                                              className="bg-blue-800 text-white px-4 py-2 text-center text-xs font-bold"
                                            >
                                              {l}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {m.map((rowVals, i) => (
                                          <tr key={i} className="border-b last:border-0">
                                            <td className="bg-blue-900 text-white px-3 py-3 text-center text-xs font-bold">
                                              {axisLabels[i]}
                                            </td>
                                            {rowVals.map((cell, j) => (
                                              <td
                                                key={j}
                                                className={
                                                  "px-4 py-3 text-center font-mono text-xs " +
                                                  (i === j
                                                    ? "bg-orange-50 font-bold text-orange-800"
                                                    : "text-gray-700 hover:bg-gray-50")
                                                }
                                              >
                                                {(i === j ? 1 : cell).toFixed(6)}
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  <p className="text-xs text-gray-400 mt-3 italic">
                                    Diagonal = scale factors &nbsp;|&nbsp; Off-diagonal = cross-axis
                                    ratios
                                  </p>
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
              <div className="text-5xl mb-3">!️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete this INS?</h3>
              <p className="text-gray-500 text-sm">
                <strong>{ins.serialNumber}</strong> and all its calibration sets will be permanently
                deleted. This cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => dispatch({ type: DETAIL_ACTIONS.CANCEL_DELETE })}
                className="flex-1 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-200 transition font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteINS}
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

export default INSDetail;
