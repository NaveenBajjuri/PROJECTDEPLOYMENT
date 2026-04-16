// ============================================================
// src/pages/INSDetail.js — INS DETAIL PAGE
// UPDATED: Added file upload (PDF/DOCX) to import table data.
//          Upload button appears above the data table.
//          On success, table and graphs refresh automatically.
// FIXED: isAdmin now read from JWT token so Approvals option
//        stays visible when Admin views an INS detail page.
// GRAPHS: Separate tabs for Gyro Graph, Accel Graph, Temp Graph
// ============================================================

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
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

// ─── GRAPH DEFINITIONS ────────────────────────────────────────
const GRAPHS = [
  {
    key:   "gyro",
    label: "📈 Gyro Graph",
    title: "Gyroscope — GX, GY, GZ vs Rate",
    lines: [
      { dataKey: "gyroX", name: "GX", color: "#6366f1" },
      { dataKey: "gyroY", name: "GY", color: "#8b5cf6" },
      { dataKey: "gyroZ", name: "GZ", color: "#a855f7" }
    ]
  },
  {
    key:   "accel",
    label: "📈 Accel Graph",
    title: "Accelerometer — AX, AY, AZ vs Rate",
    lines: [
      { dataKey: "accX", name: "AX", color: "#ef4444" },
      { dataKey: "accY", name: "AY", color: "#f97316" },
      { dataKey: "accZ", name: "AZ", color: "#eab308" }
    ]
  },
  {
    key:   "temp",
    label: "🌡️ Temp Graph",
    title: "Temperature — GT, AT vs Rate",
    lines: [
      { dataKey: "temp",    name: "GT", color: "#14b8a6" },
      { dataKey: "accTemp", name: "AT", color: "#005f73" }
    ]
  }
];

// ─── HELPER: Build recharts-compatible data array ─────────────
function buildChartData(readings) {
  return readings.map((row) => {
    const point = { rate: row.rate };
    SENSOR_COLUMNS.forEach(({ key }) => {
      if (row[key] !== null && row[key] !== undefined) {
        point[key] = row[key];
      }
    });
    return point;
  });
}

// ─── GRAPH COMPONENT ──────────────────────────────────────────
function SensorGraph({ graphDef, chartData }) {
  if (!chartData || chartData.length === 0) {
    return (
      <p className="text-gray-400 text-sm mt-4">
        No data available. Import or enter data first.
      </p>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">{graphDef.title}</h3>
      <p className="text-sm text-gray-400 mb-4">
        X-axis = Rate (°) &nbsp;|&nbsp; Y-axis = Sensor value
      </p>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 30, left: 20, bottom: 30 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="rate"
            label={{ value: "Rate (°)", position: "insideBottom", offset: -15 }}
            tick={{ fontSize: 12 }}
          />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value, name) => [
              value !== undefined ? value.toFixed(4) : "—",
              name
            ]}
            labelFormatter={(label) => "Rate: " + label + "°"}
          />
          <Legend verticalAlign="top" height={36} />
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
      <p className="text-xs text-gray-400 mt-3">
        Tip: Hover over any data point to see its exact value.
        Empty cells (null values) appear as gaps in the line.
      </p>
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

  // activeTab: "table" | "gyro" | "accel" | "temp"
  const [activeTab, setActiveTab] = useState("table");

  const [user, setUser] = useState(null);

  // ── FILE UPLOAD STATE ──────────────────────────────────────
  const [uploadFile,      setUploadFile]      = useState(null);
  const [uploading,       setUploading]       = useState(false);
  const [uploadMsg,       setUploadMsg]       = useState("");
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const fileInputRef = useRef(null);

  // ── CHART DATA ─────────────────────────────────────────────
  // Rebuilt automatically whenever editReadings changes
  const [chartData, setChartData] = useState([]);

  // FIX: read role from JWT so isAdmin is correct on this page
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

  // When active set changes → sync editReadings
  useEffect(() => {
    if (ins && ins.sets[activeSet]) {
      setEditReadings(JSON.parse(JSON.stringify(ins.sets[activeSet].readings)));
    }
  }, [ins, activeSet]);

  // Whenever editReadings changes → rebuild chartData for all graphs
  useEffect(() => {
    setChartData(buildChartData(editReadings));
  }, [editReadings]);

  // ── MANUAL CELL EDIT ───────────────────────────────────────
  const handleCellChange = (rowIndex, field, value) => {
    const updated = [...editReadings];
    updated[rowIndex][field] = value === "" ? null : parseFloat(value);
    setEditReadings(updated);
    // chartData updates automatically via useEffect above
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

  // ── FILE UPLOAD ────────────────────────────────────────────
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadFile(file);
    setUploadMsg("");
  };

  const handleFileUpload = async () => {
    if (!uploadFile) {
      setUploadMsg("❌ Please select a file first.");
      return;
    }

    const setName  = ins.sets[activeSet].setName;
    const formData = new FormData();
    formData.append("file", uploadFile);

    setUploading(true);
    setUploadMsg("");

    try {
      const res = await api.post(
        `/api/upload/ins/${id}/set/${setName}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      setUploadMsg(res.data.message);

      // Update table immediately from parsed readings — chartData auto-updates
      setEditReadings(res.data.readings);

      await fetchINS();

      setUploadFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

    } catch (err) {
      setUploadMsg(err.response?.data?.message || "❌ Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  // ── NAVIGATION ─────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleModuleClick = (mod) => {
    if (mod === "ins") return;
    if (mod === "approvals") { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  // ── FIND ACTIVE GRAPH DEFINITION ──────────────────────────
  const currentGraph = GRAPHS.find((g) => g.key === activeTab);

  // ── RENDER ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="text-5xl mb-4 animate-spin">⚙️</div>
          <p>Loading INS data...</p>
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

  return (
    <div className="min-h-screen flex flex-col">

      <Navbar onLogout={handleLogout} user={user} />

      <div className="flex flex-1">

        {/* FIX: pass isAdmin so Approvals shows for admin users */}
        <Sidebar
          activeModule="ins"
          onModuleClick={handleModuleClick}
          isAdmin={isAdmin}
        />

        <div className="flex-1 bg-gray-100 p-8 overflow-auto">

          {/* PAGE HEADER */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <button
                onClick={() => navigate("/ins")}
                className="text-blue-900 text-sm hover:underline mb-1 block"
              >
                ← Back to INS List
              </button>
              <h2 className="text-3xl font-bold text-blue-900">{ins.serialNumber}</h2>
              <p className="text-gray-500 text-sm mt-1">
                Scenario: {ins.scenario || "Not specified"}
              </p>
            </div>

            <button
              onClick={handleAddSet}
              disabled={addingSet}
              className="bg-purple-700 text-white px-5 py-2 rounded-lg hover:bg-purple-800 transition text-sm font-semibold disabled:opacity-50"
            >
              {addingSet ? "Adding..." : "+ Add New Set"}
            </button>
          </div>

          {/* SET TABS */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {ins.sets.map((set, index) => (
              <button
                key={set.setName}
                onClick={() => setActiveSet(index)}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition
                  ${activeSet === index
                    ? "bg-blue-900 text-white shadow"
                    : "bg-white text-blue-900 border border-blue-900 hover:bg-blue-50"
                  }`}
              >
                {set.setName}
              </button>
            ))}
          </div>

          {/* VIEW TAB SWITCHER: Table + Gyro + Accel + Temp */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {/* Data Table tab */}
            <button
              onClick={() => setActiveTab("table")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition
                ${activeTab === "table"
                  ? "bg-blue-900 text-white"
                  : "bg-white text-gray-600 hover:bg-gray-200"}`}
            >
              📋 Data Table
            </button>

            {/* One button per graph */}
            {GRAPHS.map((graph) => (
              <button
                key={graph.key}
                onClick={() => setActiveTab(graph.key)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition
                  ${activeTab === graph.key
                    ? "bg-blue-900 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-200"}`}
              >
                {graph.label}
              </button>
            ))}
          </div>

          {/* GENERAL MESSAGE (save / addset errors) */}
          {msg && (
            <div className={`p-3 rounded-lg mb-4 text-sm font-medium
              ${msg.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              {msg}
            </div>
          )}

          {/* ── FILE UPLOAD PANEL (table tab only) ─────────── */}
          {activeTab === "table" && (
            <div className="mb-4">

              {/* Toggle button */}
              <button
                onClick={() => { setShowUploadPanel((p) => !p); setUploadMsg(""); }}
                className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold"
              >
                <span>📂</span>
                {showUploadPanel ? "Hide File Import" : "Import from File (PDF / DOCX)"}
              </button>

              {/* Upload panel */}
              {showUploadPanel && (
                <div className="mt-3 bg-white border border-indigo-100 rounded-xl p-6 shadow-sm">

                  <h4 className="font-bold text-gray-800 mb-1">
                    Import data for {ins.sets[activeSet]?.setName}
                  </h4>
                  <p className="text-sm text-gray-500 mb-4">
                    Upload a <strong>PDF</strong> or <strong>DOCX</strong> file containing the sensor data table.
                    The file must have a table with the same column order as shown below:
                  </p>

                  {/* Expected format hint */}
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4 overflow-x-auto">
                    <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">
                      Expected column order in your file:
                    </p>
                    <p className="text-xs font-mono text-gray-600 bg-white border border-gray-200 rounded p-2">
                      Rate | GX | GY | GZ | AX | AY | AZ | GT | AT (optional) | ERR_CNT (optional)
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Header row is auto-skipped. Rows are sorted by Rate after import.
                    </p>
                  </div>

                  {/* File picker */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition px-4 py-2 rounded-lg cursor-pointer text-sm font-medium text-gray-700">
                      <span>📄</span>
                      Choose File
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".txt,.pdf,.doc,.docx,.tsv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>

                    {/* Show selected filename */}
                    {uploadFile && (
                      <span className="text-sm text-gray-600 flex items-center gap-1">
                        <span className="text-green-500">✓</span>
                        {uploadFile.name}
                        <button
                          onClick={() => {
                            setUploadFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                            setUploadMsg("");
                          }}
                          className="ml-1 text-gray-400 hover:text-red-500 text-xs"
                        >
                          ✕
                        </button>
                      </span>
                    )}

                    <button
                      onClick={handleFileUpload}
                      disabled={uploading || !uploadFile}
                      className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold disabled:opacity-40 flex items-center gap-2"
                    >
                      {uploading ? (
                        <>
                          <span className="animate-spin inline-block">⚙️</span>
                          Parsing...
                        </>
                      ) : (
                        "Upload & Import"
                      )}
                    </button>
                  </div>

                  {/* Upload result message */}
                  {uploadMsg && (
                    <div className={`mt-3 p-3 rounded-lg text-sm font-medium
                      ${uploadMsg.includes("✅") || uploadMsg.toLowerCase().includes("import") || uploadMsg.toLowerCase().includes("success")
                        ? "bg-green-50 text-green-700 border border-green-200"
                        : "bg-red-50 text-red-600 border border-red-200"}`}>
                      {uploadMsg}
                    </div>
                  )}

                  {/* Tips */}
                  <div className="mt-4 border-t pt-3">
                    <p className="text-xs text-gray-400 font-semibold mb-1">Tips:</p>
                    <ul className="text-xs text-gray-400 space-y-0.5 list-disc list-inside">
                      <li>Column order must be: Rate, GX, GY, GZ, AX, AY, AZ, GT, AT (optional), ERR_CNT (optional)</li>
                      <li>Scanned PDF images cannot be parsed — use a text-based PDF or DOCX</li>
                      <li>Importing will overwrite the current values in {ins.sets[activeSet]?.setName}</li>
                    </ul>
                  </div>

                </div>
              )}
            </div>
          )}

          {/* ── DATA TABLE ──────────────────────────────────── */}
          {activeTab === "table" && (
            <div className="bg-white rounded-xl shadow overflow-x-auto">

              <div className="flex items-center justify-between px-6 py-4 border-b">
                <h3 className="font-bold text-gray-700">
                  {ins.sets[activeSet]?.setName} — Sensor Data
                </h3>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 transition text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? "Saving..." : "💾 Save Data"}
                </button>
              </div>

              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold border-r bg-blue-900 text-white">
                      Rate (°)
                    </th>
                    {SENSOR_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className="px-4 py-3 text-center font-semibold border-r"
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {editReadings.map((row, rowIdx) => (
                    <tr key={rowIdx} className="border-b hover:bg-gray-50 transition">
                      <td className="px-4 py-2 font-bold text-blue-900 border-r bg-blue-50 text-center">
                        {row.rate}°
                      </td>
                      {SENSOR_COLUMNS.map((col) => (
                        <td key={col.key} className="px-2 py-1 border-r text-center">
                          <input
                            type="number"
                            step="any"
                            value={
                              row[col.key] !== null && row[col.key] !== undefined
                                ? row[col.key]
                                : ""
                            }
                            onChange={(e) => handleCellChange(rowIdx, col.key, e.target.value)}
                            className="w-full text-center border-0 bg-transparent outline-none focus:bg-blue-50 rounded p-1 text-sm"
                            placeholder="—"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              {editReadings.length === 0 && (
                <p className="text-gray-400 text-sm p-6">
                  No rows yet. Import a file or add a set.
                </p>
              )}

            </div>
          )}

          {/* ── GRAPH TABS (Gyro / Accel / Temp) ────────────── */}
          {currentGraph && (
            <div className="space-y-2">
              <p className="text-sm text-gray-500 mb-4">
                Showing: <strong>{ins.sets[activeSet]?.setName}</strong> &nbsp;|&nbsp;
                {editReadings.length} data rows &nbsp;|&nbsp;
                Switch sets above to compare. Save data first if you edited cells.
              </p>
              <SensorGraph graphDef={currentGraph} chartData={chartData} />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default INSDetail;