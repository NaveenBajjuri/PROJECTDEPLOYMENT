// ============================================================
// src/pages/CalibrationPage.js — CALIBRATION MODULE
// Features:
//   - Upload calibration folder (parses files into rows)
//   - Dropdown list of INS records (from INS module)
//   - Dropdown of Sets present in the selected INS
//   - Dropdown for X-axis column number (based on set data)
//   - Dropdown for Y-axis column number (based on set data)
//   - Graph rendered based on selected X and Y column values
// ============================================================

import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import api from "../api/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole";

// All possible columns that appear in an INS reading row (in display order)
const INS_COLUMNS = [
  { no: 1, key: "rate", label: "Col 1 — Rate (°)" },
  { no: 2, key: "gyroX", label: "Col 2 — Gyro X" },
  { no: 3, key: "gyroY", label: "Col 3 — Gyro Y" },
  { no: 4, key: "gyroZ", label: "Col 4 — Gyro Z" },
  { no: 5, key: "accX", label: "Col 5 — Acc X" },
  { no: 6, key: "accY", label: "Col 6 — Acc Y" },
  { no: 7, key: "accZ", label: "Col 7 — Acc Z" },
  { no: 8, key: "temp", label: "Col 8 — Gyro Temp" },
  { no: 9, key: "accTemp", label: "Col 9 — Acc Temp" },
  { no: 10, key: "errCount", label: "Col 10 — ERR_CNT" },
];

const GRAPH_COLORS = [
  "#6366f1",
  "#ef4444",
  "#f97316",
  "#14b8a6",
  "#8b5cf6",
  "#eab308",
];

// ─── Calibration Graph ────────────────────────────────────────
function CalibrationGraph({ chartData, xCol }) {
  // X axis = sensor column (e.g. Gyro X), Y axis = degree/rate values
  if (!chartData || chartData.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow p-5 sm:p-8 text-center">
        <p className="text-4xl mb-3">📊</p>
        <p className="text-gray-400 text-sm">
          No data to display. Select an INS, set, and a sensor column above.
        </p>
      </div>
    );
  }
  if (!xCol) {
    return (
      <div className="bg-white rounded-xl shadow p-5 sm:p-8 text-center">
        <p className="text-gray-400 text-sm">
          Please select an X axis (sensor column) to plot.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">
        Calibration Graph
      </h3>
      <p className="text-sm text-gray-400 mb-4">
        X = <strong>{xCol.label}</strong> &nbsp;|&nbsp; Y = <strong>Degree (°)</strong>
      </p>
      <ResponsiveContainer width="100%" height={360}>
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 20, left: 10, bottom: 40 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey={xCol.key}
            label={{ value: xCol.label, position: "insideBottom", offset: -20 }}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            dataKey="rate"
            label={{ value: "Degree (°)", angle: -90, position: "insideLeft", offset: 10 }}
            tick={{ fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => [
              value !== undefined ? value + "°" : "—",
              "Degree",
            ]}
            labelFormatter={(label) => `${xCol.label}: ${label}`}
          />
          <Legend verticalAlign="top" height={36} />
          <Line
            type="monotone"
            dataKey="rate"
            name="Degree (°)"
            stroke={GRAPH_COLORS[0]}
            strokeWidth={2}
            dot={{ r: 4, fill: GRAPH_COLORS[0] }}
            activeDot={{ r: 6 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────
function CalibrationPage() {
  const navigate = useNavigate();
  const isAdmin = getRoleFromToken() === "Admin";

  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [insList, setInsList] = useState([]);
  const [loadingINS, setLoadingINS] = useState(true);

  // Selections
  const [selectedINSId, setSelectedINSId] = useState("");
  const [insDetail, setInsDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedSet, setSelectedSet] = useState("");
  const [xColNo, setXColNo] = useState("");

  // Upload state
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const folderInputRef = useRef(null);

  // Chart data derived from selection
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    api
      .get("/api/profile/me")
      .then((res) => setUser(res.data))
      .catch(() => {});
    fetchINSList();
  }, []);

  const fetchINSList = async () => {
    setLoadingINS(true);
    try {
      const res = await api.get("/api/ins/all");
      setInsList(res.data);
    } catch (err) {
      console.error("Failed to fetch INS list", err);
    } finally {
      setLoadingINS(false);
    }
  };

  // When INS selection changes, fetch its detail
  useEffect(() => {
    if (!selectedINSId) {
      setInsDetail(null);
      setSelectedSet("");
      setChartData([]);
      return;
    }
    setLoadingDetail(true);
    setSelectedSet("");
    setXColNo("");
    setChartData([]);
    api
      .get(`/api/ins/${selectedINSId}`)
      .then((res) => {
        setInsDetail(res.data);
        if (res.data.sets && res.data.sets.length > 0) {
          setSelectedSet(res.data.sets[0].setName);
        }
      })
      .catch(() => setInsDetail(null))
      .finally(() => setLoadingDetail(false));
  }, [selectedINSId]);

  // When set / x / y change, rebuild chart data
  // X axis = sensor column selected by user
  // Y axis = degree/rate values from the readings (rate field)
  useEffect(() => {
    if (!insDetail || !selectedSet || !xColNo) {
      setChartData([]);
      return;
    }
    const set = insDetail.sets.find((s) => s.setName === selectedSet);
    if (!set || !set.readings || set.readings.length === 0) {
      setChartData([]);
      return;
    }
    const xKey = INS_COLUMNS.find((c) => c.no === parseInt(xColNo))?.key;
    if (!xKey) {
      setChartData([]);
      return;
    }

    // Build chart points: X = selected sensor column value, Y = degree (rate)
    // Sorted by degree (rate) value ascending
    const points = set.readings
      .map((r) => ({ [xKey]: r[xKey], rate: r.rate }))
      .filter((p) => p[xKey] !== null && p[xKey] !== undefined && p.rate !== null && p.rate !== undefined)
      .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0));
    setChartData(points);
  }, [insDetail, selectedSet, xColNo]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleModuleClick = (mod) => {
    if (mod === "calibration") return;
    if (mod === "ins") {
      navigate("/ins");
      return;
    }
    if (mod === "dcdc") {
      navigate("/dcdc");
      return;
    }
    if (mod === "imu") {
      navigate("/imu");
      return;
    }
    if (mod === "approvals") {
      navigate("/admin");
      return;
    }
    if (mod === "users") {
      navigate("/admin");
      return;
    }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // ── FOLDER UPLOAD ─────────────────────────────────────────
  const handleFolderSelect = (e) => {
    setUploadFiles(Array.from(e.target.files));
    setUploadMsg("");
  };

  const handleFolderUpload = async () => {
    if (!selectedINSId) {
      setUploadMsg("❌ Please select an INS unit first.");
      return;
    }
    if (!uploadFiles.length) {
      setUploadMsg("❌ Please select a folder or files first.");
      return;
    }
    const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
    const sorted = Array.from(uploadFiles)
      .filter((f) => validExts.includes(f.name.toLowerCase().split(".").pop()))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (sorted.length === 0) {
      setUploadMsg("❌ No valid files found. Accepted: PDF, DOCX, TXT, TSV.");
      return;
    }

    setUploading(true);
    setUploadMsg("");
    try {
      const formData = new FormData();
      sorted.forEach((f) => formData.append("files", f));

      const res = await api.post(
        `/api/upload/ins/${selectedINSId}/folder`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );

      const { imported = [], failed = [] } = res.data;
      const errText = failed.length
        ? `\n⚠️ ${failed.length} file(s) failed.`
        : "";
      setUploadMsg(
        `✅ Uploaded ${imported.length} file(s) → ${imported.map((r) => `${r.setName} (${r.rowCount} rows)`).join(", ")}${errText}`,
      );
      setUploadFiles([]);
      if (folderInputRef.current) folderInputRef.current.value = "";

      // Refresh INS detail to get new sets
      const refreshed = await api.get(`/api/ins/${selectedINSId}`);
      setInsDetail(refreshed.data);
    } catch (err) {
      setUploadMsg(
        "❌ Upload failed: " + (err.response?.data?.message || err.message),
      );
    } finally {
      setUploading(false);
    }
  };

  const selectedSetObj = insDetail?.sets?.find(
    (s) => s.setName === selectedSet,
  );
  const xColDef = INS_COLUMNS.find((c) => c.no === parseInt(xColNo));
  // Y axis is always degree/rate from the readings
  const yColDef = xColDef ? { key: "rate", label: "Degree (°)", no: 0 } : null;

  // Available sensor columns for the X-axis (all except the rate/degree col itself — or include all)
  const availableCols = React.useMemo(() => {
    if (
      !selectedSetObj ||
      !selectedSetObj.readings ||
      selectedSetObj.readings.length === 0
    ) {
      return INS_COLUMNS;
    }
    return INS_COLUMNS.filter((col) =>
      selectedSetObj.readings.some(
        (r) => r[col.key] !== null && r[col.key] !== undefined,
      ),
    );
  }, [selectedSetObj]);

  // Available degree values from the selected set readings
  const availableDegrees = React.useMemo(() => {
    if (!selectedSetObj || !selectedSetObj.readings) return [];
    return selectedSetObj.readings
      .map((r) => r.rate)
      .filter((v) => v !== null && v !== undefined)
      .sort((a, b) => a - b);
  }, [selectedSetObj]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar
          activeModule="calibration"
          onModuleClick={handleModuleClick}
          isAdmin={isAdmin}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <div className="min-w-0 flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto">
          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900 flex items-center gap-2">
                <span>🔬</span> Calibration
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Visualise INS calibration data by column
              </p>
            </div>
          </div>

          {/* ── UPLOAD PANEL ──────────────────────────────────── */}
          <div className="mb-6">
            <button
              onClick={() => {
                setShowUploadPanel((p) => !p);
                setUploadMsg("");
              }}
              className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold"
            >
              <span>📁</span>
              {showUploadPanel
                ? "Hide Folder Import"
                : "Upload Calibration Folder"}
            </button>

            {showUploadPanel && (
              <div className="mt-3 bg-white border border-indigo-100 rounded-xl p-5 shadow-sm">
                <h4 className="font-bold text-gray-800 mb-1">
                  Import Calibration Data into INS
                </h4>
                <p className="text-sm text-gray-500 mb-1">
                  Select an INS unit below, then upload a folder.{" "}
                  <strong>Each file → one Set</strong>.
                </p>
                <p className="text-xs text-indigo-500 mb-4 font-medium">
                  📌 Files assigned alphabetically: file_01 → Set1, file_02 →
                  Set2, etc.
                </p>

                {/* INS selector inside upload panel */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">
                    Target INS Unit
                  </label>
                  <select
                    value={selectedINSId}
                    onChange={(e) => setSelectedINSId(e.target.value)}
                    className="border p-2.5 rounded-lg text-sm w-full sm:max-w-sm focus:ring-2 focus:ring-blue-900 outline-none"
                  >
                    <option value="">— Select INS —</option>
                    {insList.map((ins) => (
                      <option key={ins._id} value={ins._id}>
                        {ins.serialNumber}
                        {ins.scenario ? ` — ${ins.scenario}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
                  <p className="text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                    Expected column order:
                  </p>
                  <p className="text-xs font-mono text-gray-600 bg-white border border-gray-200 rounded p-2">
                    Rate | GX | GY | GZ | AX | AY | AZ | GT | AT | ERR_CNT
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                    <span>📂</span> Select Folder
                    <input
                      ref={folderInputRef}
                      type="file"
                      multiple
                      webkitdirectory=""
                      directory=""
                      accept=".txt,.pdf,.doc,.docx,.tsv"
                      onChange={handleFolderSelect}
                      className="hidden"
                    />
                  </label>
                  <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                    <span>📄</span> Select Files
                    <input
                      type="file"
                      multiple
                      accept=".txt,.pdf,.doc,.docx,.tsv"
                      onChange={handleFolderSelect}
                      className="hidden"
                    />
                  </label>
                  {uploadFiles.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-green-600 font-medium">
                        ✓ {uploadFiles.length} file(s) selected
                      </span>
                      <button
                        onClick={() => {
                          setUploadFiles([]);
                          if (folderInputRef.current)
                            folderInputRef.current.value = "";
                          setUploadMsg("");
                        }}
                        className="text-gray-400 hover:text-red-500 text-xs"
                      >
                        ✕ Clear
                      </button>
                    </div>
                  )}
                  <button
                    onClick={handleFolderUpload}
                    disabled={
                      uploading || !uploadFiles.length || !selectedINSId
                    }
                    className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold disabled:opacity-40 flex items-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <span className="animate-spin inline-block">⚙️</span>{" "}
                        Processing...
                      </>
                    ) : (
                      "🚀 Upload & Create Sets"
                    )}
                  </button>
                </div>

                {uploadFiles.length > 0 &&
                  (() => {
                    const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
                    const sorted = Array.from(uploadFiles)
                      .filter((f) =>
                        validExts.includes(
                          f.name.toLowerCase().split(".").pop(),
                        ),
                      )
                      .sort((a, b) => a.name.localeCompare(b.name));
                    const skipped = uploadFiles.length - sorted.length;
                    return (
                      <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-44 overflow-y-auto">
                        <p className="text-xs font-semibold text-gray-500 mb-2">
                          File → Set mapping ({sorted.length} valid file
                          {sorted.length !== 1 ? "s" : ""}
                          {skipped > 0 ? `, ${skipped} skipped` : ""}):
                        </p>
                        {sorted.map((f, i) => (
                          <div
                            key={i}
                            className="text-xs text-gray-700 flex items-center gap-2 py-0.5"
                          >
                            <span className="bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded text-xs min-w-[42px] text-center">
                              Set{i + 1}
                            </span>
                            <span className="text-blue-500">📄</span>
                            <span className="truncate">{f.name}</span>
                          </div>
                        ))}
                        {skipped > 0 && (
                          <p className="text-xs text-orange-500 mt-1">
                            ⚠️ {skipped} file(s) skipped (unsupported format)
                          </p>
                        )}
                      </div>
                    );
                  })()}

                {uploadMsg && (
                  <div
                    className={
                      "mt-3 p-3 rounded-lg text-sm font-medium " +
                      (uploadMsg.includes("✅")
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-600 border border-red-200")
                    }
                  >
                    {uploadMsg}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── SELECTION PANEL ───────────────────────────────── */}
          <div className="bg-white rounded-xl shadow p-5 mb-6">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <span>⚙️</span> Configure Graph
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. INS Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  INS Unit
                </label>
                {loadingINS ? (
                  <p className="text-xs text-gray-400">Loading INS list...</p>
                ) : (
                  <select
                    value={selectedINSId}
                    onChange={(e) => setSelectedINSId(e.target.value)}
                    className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none bg-gray-50"
                  >
                    <option value="">— Select INS —</option>
                    {insList.map((ins) => (
                      <option key={ins._id} value={ins._id}>
                        {ins.serialNumber}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* 2. Set Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  Set
                </label>
                {loadingDetail ? (
                  <p className="text-xs text-gray-400">Loading sets...</p>
                ) : (
                  <select
                    value={selectedSet}
                    onChange={(e) => {
                      setSelectedSet(e.target.value);
                      setXColNo("");
                                      }}
                    disabled={!insDetail}
                    className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none bg-gray-50 disabled:opacity-50"
                  >
                    <option value="">— Select Set —</option>
                    {(insDetail?.sets || []).map((s) => (
                      <option key={s.setName} value={s.setName}>
                        {s.setName}
                      </option>
                    ))}
                  </select>
                )}
                {insDetail && (
                  <p className="text-xs text-gray-400 mt-1">
                    {insDetail.sets.length} set(s) available
                  </p>
                )}
              </div>

              {/* 3. X Axis Column */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  X Axis Column
                </label>
                <select
                  value={xColNo}
                  onChange={(e) => setXColNo(e.target.value)}
                  disabled={!selectedSet}
                  className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none bg-gray-50 disabled:opacity-50"
                >
                  <option value="">— Select X Column —</option>
                  {availableCols.map((col) => (
                    <option key={col.no} value={col.no}>
                      {col.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Y Axis — shows degree values from the data */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  Y Axis — Degrees (°)
                </label>
                <div className="w-full border p-2.5 rounded-lg text-sm bg-blue-50 text-blue-800 font-semibold">
                  {availableDegrees.length > 0
                    ? availableDegrees.map((d) => `${d}°`).join(", ")
                    : "— Degrees auto-detected from data —"}
                </div>
                <p className="text-xs text-gray-400 mt-1">Y axis always shows the calibration degree angles from the dataset</p>
              </div>
            </div>

            {/* Summary strip */}
            {selectedINSId && insDetail && (
              <div className="mt-4 pt-4 border-t flex flex-wrap gap-3 text-xs text-gray-500">
                <span className="bg-blue-50 border border-blue-200 text-blue-700 px-2 py-1 rounded font-semibold">
                  INS: {insDetail.serialNumber}
                </span>
                {selectedSet && (
                  <span className="bg-purple-50 border border-purple-200 text-purple-700 px-2 py-1 rounded font-semibold">
                    Set: {selectedSet}
                  </span>
                )}
                {selectedSetObj && (
                  <span className="bg-gray-100 border border-gray-200 text-gray-600 px-2 py-1 rounded">
                    {selectedSetObj.readings?.length || 0} rows
                  </span>
                )}
                {xColDef && (
                  <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-1 rounded font-semibold">
                    X: {xColDef.label}
                  </span>
                )}
                {yColDef && (
                  <span className="bg-green-50 border border-green-200 text-green-700 px-2 py-1 rounded font-semibold">
                    Y: {yColDef.label}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* ── DATA PREVIEW TABLE ────────────────────────────── */}
          {selectedSetObj &&
            selectedSetObj.readings &&
            selectedSetObj.readings.length > 0 &&
            xColDef && (
              <div className="bg-white rounded-xl shadow mb-6 overflow-x-auto">
                <div className="px-5 py-4 border-b">
                  <h3 className="font-bold text-gray-700">
                    Data Preview — {selectedSet} &nbsp;
                    <span className="text-sm font-normal text-gray-400">
                      (showing {xColDef.label} vs Degree °)
                    </span>
                  </h3>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold border-r text-xs text-gray-500 uppercase tracking-wide">
                        Row
                      </th>
                      <th className="px-4 py-3 text-center font-semibold border-r bg-blue-50 text-blue-800 text-xs uppercase tracking-wide">
                        X — {xColDef.label}
                      </th>
                      <th className="px-4 py-3 text-center font-semibold text-xs text-green-700 bg-green-50 uppercase tracking-wide">
                        Y — Degree (°)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSetObj.readings.slice(0, 20).map((row, i) => (
                      <tr key={i} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-2 text-gray-400 text-xs border-r">
                          {i + 1}
                        </td>
                        <td className="px-4 py-2 text-center border-r font-mono text-blue-700 text-sm">
                          {row[xColDef.key] !== null &&
                          row[xColDef.key] !== undefined
                            ? row[xColDef.key]
                            : "—"}
                        </td>
                        <td className="px-4 py-2 text-center font-mono text-green-700 text-sm">
                          {row.rate !== null && row.rate !== undefined
                            ? row.rate + "°"
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {selectedSetObj.readings.length > 20 && (
                  <p className="text-xs text-gray-400 px-5 py-3">
                    Showing first 20 of {selectedSetObj.readings.length} rows.
                    Graph uses all rows.
                  </p>
                )}
              </div>
            )}

          {/* ── GRAPH ─────────────────────────────────────────── */}
          <CalibrationGraph
            chartData={chartData}
            xCol={xColDef}
          />

          {/* Empty state */}
          {!selectedINSId && !loadingINS && (
            <div className="mt-6 text-center py-16 text-gray-400">
              <p className="text-5xl mb-3">🔬</p>
              <p className="text-lg font-semibold">No INS selected</p>
              <p className="text-sm mt-1">
                Select an INS unit from the dropdown above to begin visualising
                calibration data.
              </p>
              {insList.length === 0 && (
                <button
                  onClick={() => navigate("/create-ins")}
                  className="mt-4 bg-blue-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-800 transition"
                >
                  + Create your first INS
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CalibrationPage;
