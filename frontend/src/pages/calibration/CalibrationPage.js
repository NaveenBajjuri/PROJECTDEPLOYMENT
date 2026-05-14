// ============================================================
// src/pages/CalibrationPage.js — CALIBRATION MODULE (v4)
// Step-by-step flow:
//   Step 1 — Select INS unit
//   Step 2 — Select Set (all columns come from this one set)
//   Step 3 — Select X Axis column
//   Step 4 — Select Y Axis column
//   Step 5 — Graph rendered automatically
// ============================================================

import React, { useEffect, useMemo, useState, useRef, useReducer } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/api";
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
} from "recharts";

import {
  calibrationReducer,
  calibrationInitialState,
  CAL_ACTIONS,
} from "../../reducers/calibrationReducer";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { clearToken, getRoleFromToken } from "../../utils/tokenUtils";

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

function getAvailableCols(readings) {
  if (!readings || readings.length === 0) return INS_COLUMNS;
  return INS_COLUMNS.filter((col) =>
    readings.some((r) => r[col.key] !== null && r[col.key] !== undefined)
  );
}

function StepBadge({ number, label, active, done }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={
          "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all " +
          (done
            ? "bg-green-500 border-green-500 text-white"
            : active
            ? "bg-blue-900 border-blue-900 text-white"
            : "bg-white border-gray-300 text-gray-400")
        }
      >
        {done ? "✓" : number}
      </div>
      <span
        className={
          "text-xs font-semibold uppercase tracking-wide " +
          (active ? "text-blue-900" : done ? "text-green-600" : "text-gray-400")
        }
      >
        {label}
      </span>
    </div>
  );
}

function CalibrationGraph({ chartData, xDef, yDef, setName }) {
  if (!xDef || !yDef || !chartData || chartData.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow p-10 text-center">
        <p className="text-5xl mb-3">📊</p>
        <p className="text-gray-400 text-sm">
          {!xDef || !yDef
            ? "Select X and Y columns above to render the graph."
            : "No data points available for the selected columns."}
        </p>
      </div>
    );
  }
  return (
    <div className="bg-white p-5 md:p-7 rounded-2xl shadow">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
        <div>
          <h3 className="text-lg font-bold text-gray-800">Calibration Graph</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Set: <strong>{setName}</strong>
          </p>
        </div>
        <div className="flex gap-2 text-xs flex-wrap">
          <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-1 rounded font-semibold">
            X: {xDef.label}
          </span>
          <span className="text-gray-300 flex items-center">vs</span>
          <span className="bg-red-50 border border-red-200 text-red-700 px-2 py-1 rounded font-semibold">
            Y: {yDef.label}
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={380}>
        <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 50 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="xVal"
            label={{ value: xDef.label, position: "insideBottom", offset: -30, fontSize: 12 }}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => parseFloat(v).toFixed(3)}
          />
          <YAxis
            label={{ value: yDef.label, angle: -90, position: "insideLeft", offset: 15, fontSize: 12 }}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => parseFloat(v).toFixed(3)}
          />
          <Tooltip
            formatter={(value) => [
              value !== undefined ? parseFloat(value).toFixed(6) : "—",
              yDef.label,
            ]}
            labelFormatter={(label) => xDef.label + ": " + parseFloat(label).toFixed(6)}
          />
          <Legend verticalAlign="top" height={36} />
          <Line
            type="monotone"
            dataKey="yVal"
            name={yDef.label}
            stroke="#ef4444"
            strokeWidth={2}
            dot={{ r: 3, fill: "#ef4444" }}
            activeDot={{ r: 5 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
      <p className="text-xs text-gray-400 mt-2 text-right">{chartData.length} data points</p>
    </div>
  );
}

function CalibrationPage() {
  const navigate = useNavigate();
  const isAdmin = getRoleFromToken() === "Admin";

  const [state, dispatch] = useReducer(calibrationReducer, calibrationInitialState);
  const {
    user, insList, loadingINS, selectedINSId,
    insDetail, loadingDetail, xAxis, yAxis, chartData, pdfLoading,
  } = state;

  const [selectedSet, setSelectedSet] = useState("");
  const [setReadings, setSetReadings] = useState(null);
  // Derive creator name from the populated createdBy field on insDetail
  const insCreatorName = insDetail?.createdBy
    ? insDetail.createdBy.fullName || insDetail.createdBy.username || insDetail.createdBy.email || "Unknown"
    : null;
  const [loadingSetReadings, setLoadingSetReadings] = useState(false);
  const readingsCacheRef = useRef({});

  useEffect(() => {
    profileService.getMe()
      .then((res) => dispatch({ type: CAL_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
    fetchINSList();
  }, []);

  const fetchINSList = async () => {
    dispatch({ type: CAL_ACTIONS.SET_LOADING_INS, payload: true });
    try {
      const res = await insService.getAll();
      dispatch({ type: CAL_ACTIONS.SET_INS_LIST, payload: res.data });
    } catch (err) {
      console.error("Failed to fetch INS list", err);
    } finally {
      dispatch({ type: CAL_ACTIONS.SET_LOADING_INS, payload: false });
    }
  };

  // Reset all downstream state when INS changes
  useEffect(() => {
    setSelectedSet("");
    setSetReadings(null);
    readingsCacheRef.current = {};
    dispatch({ type: CAL_ACTIONS.SET_X_AXIS, payload: { setName: "", colNo: "" } });
    dispatch({ type: CAL_ACTIONS.SET_Y_AXIS, payload: { setName: "", colNo: "" } });
    dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });

    if (!selectedINSId) {
      dispatch({ type: CAL_ACTIONS.SET_INS_DETAIL, payload: null });
      return;
    }
    dispatch({ type: CAL_ACTIONS.SET_LOADING_DETAIL, payload: true });
    api
      .get("/api/ins/" + selectedINSId)
      .then((res) => dispatch({ type: CAL_ACTIONS.SET_INS_DETAIL, payload: res.data }))
      .catch(() => dispatch({ type: CAL_ACTIONS.SET_INS_DETAIL, payload: null }))
      .finally(() => dispatch({ type: CAL_ACTIONS.SET_LOADING_DETAIL, payload: false }));
  }, [selectedINSId]);

  // Fetch readings when set is selected
  useEffect(() => {
    dispatch({ type: CAL_ACTIONS.SET_X_AXIS, payload: { setName: "", colNo: "" } });
    dispatch({ type: CAL_ACTIONS.SET_Y_AXIS, payload: { setName: "", colNo: "" } });
    dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });

    if (!selectedSet || !selectedINSId) {
      setSetReadings(null);
      return;
    }
    if (readingsCacheRef.current[selectedSet] !== undefined) {
      setSetReadings(readingsCacheRef.current[selectedSet]);
      return;
    }
    setLoadingSetReadings(true);
    setSetReadings(null);
    // Find the set object from insDetail to know if it is file-based
    const setObj = insDetail?.sets?.find(
      (s) => s.setName.toLowerCase() === selectedSet.toLowerCase()
    );
    const isFileBased =
      setObj?.files &&
      typeof setObj.files === "object" &&
      Object.keys(setObj.files).length > 0;

    const doFetch = () =>
      insService
        .getSetReadings(selectedINSId, selectedSet)
        .then((res) => {
          const readings = res.data.readings || [];
          if (res.data.parseError) {
            console.warn("[CalibrationPage] Server parse error:", res.data.parseError);
          }
          readingsCacheRef.current[selectedSet] = readings;
          setSetReadings(readings);
        })
        .catch((err) => {
          console.error("[CalibrationPage] getSetReadings failed:", err?.response?.data || err.message);
          readingsCacheRef.current[selectedSet] = [];
          setSetReadings([]);
        })
        .finally(() => setLoadingSetReadings(false));

    if (isFileBased) {
      // File-based sets: readings live on disk and are parsed on-demand.
      // Give the server one retry with a short delay in case of a transient read error.
      doFetch().catch(() => setTimeout(doFetch, 1500));
    } else {
      doFetch();
    }
  }, [selectedSet, selectedINSId]);

  // Rebuild chart when x/y columns change
  useEffect(() => {
    if (!setReadings || !xAxis.colNo || !yAxis.colNo) {
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      return;
    }
    const xKey = INS_COLUMNS.find((c) => c.no === parseInt(xAxis.colNo))?.key;
    const yKey = INS_COLUMNS.find((c) => c.no === parseInt(yAxis.colNo))?.key;
    if (!xKey || !yKey || !setReadings.length) {
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      return;
    }
    const points = [];
    for (let i = 0; i < setReadings.length; i++) {
      const xVal = setReadings[i][xKey];
      const yVal = setReadings[i][yKey];
      if (xVal !== null && xVal !== undefined && yVal !== null && yVal !== undefined) {
        points.push({
          xVal: parseFloat(parseFloat(xVal).toFixed(6)),
          yVal: parseFloat(parseFloat(yVal).toFixed(6)),
        });
      }
    }
    dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: points });
  }, [xAxis.colNo, yAxis.colNo, setReadings]);

  const availableCols = useMemo(
    () => (setReadings ? getAvailableCols(setReadings) : []),
    [setReadings]
  );

  const xColDef = INS_COLUMNS.find((c) => c.no === parseInt(xAxis.colNo)) || null;
  const yColDef = INS_COLUMNS.find((c) => c.no === parseInt(yAxis.colNo)) || null;

  const step1Done = !!insDetail;
  const step2Done = step1Done && !!selectedSet && !!setReadings;
  const step3Done = step2Done && !!xAxis.colNo;
  const step4Done = step3Done && !!yAxis.colNo;

  const handleDownloadPDF = async () => {
    if (!insDetail || !xColDef || !yColDef || chartData.length === 0) {
      alert("Please complete all steps and ensure the graph has data.");
      return;
    }
    dispatch({ type: CAL_ACTIONS.SET_PDF_LOADING, payload: true });
    try {
      const reportDate = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
      const W = 660, H = 280, padL = 65, padB = 50, padT = 30, padR = 25;
      const iW = W - padL - padR, iH = H - padT - padB;
      const xVals = chartData.map((d) => d.xVal);
      const yVals = chartData.map((d) => d.yVal);
      const xMin = Math.min(...xVals), xMax = Math.max(...xVals);
      const yMin = Math.min(...yVals), yMax = Math.max(...yVals);
      const xRange = xMax - xMin || 1, yRange = yMax - yMin || 1;
      const toSvgX = (v) => padL + ((v - xMin) / xRange) * iW;
      const toSvgY = (v) => padT + iH - ((v - yMin) / yRange) * iH;
      const axisLines = '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + iH) + '" stroke="#94a3b8" stroke-width="1.5"/><line x1="' + padL + '" y1="' + (padT + iH) + '" x2="' + (padL + iW) + '" y2="' + (padT + iH) + '" stroke="#94a3b8" stroke-width="1.5"/>';
      let yGrid = "", yLabels = "";
      for (let i = 0; i <= 5; i++) {
        const v = yMin + (yRange * i) / 5; const y = toSvgY(v);
        yGrid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (padL + iW) + '" y2="' + y + '" stroke="#e2e8f0" stroke-width="1"/>';
        yLabels += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" font-size="10" text-anchor="end" fill="#64748b">' + v.toFixed(2) + '</text>';
      }
      let xLabels = "";
      const n = chartData.length, xStep = Math.max(1, Math.floor(n / 8));
      for (let i = 0; i < n; i += xStep) {
        const x = toSvgX(chartData[i].xVal);
        xLabels += '<text x="' + x + '" y="' + (padT + iH + 18) + '" font-size="10" text-anchor="middle" fill="#64748b">' + chartData[i].xVal + '</text>';
      }
      const pts = chartData.map((d) => toSvgX(d.xVal) + "," + toSvgY(d.yVal)).join(" ");
      const polyline = '<polyline points="' + pts + '" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linejoin="round"/>';
      const dots = chartData.map((d) => '<circle cx="' + toSvgX(d.xVal) + '" cy="' + toSvgY(d.yVal) + '" r="3.5" fill="#ef4444"/>').join("");
      const svgString = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" style="background:#fff"><rect width="' + W + '" height="' + H + '" fill="white"/>' + yGrid + axisLines + polyline + dots + yLabels + xLabels + '</svg>';

      const graphImgSrc = await new Promise((resolve) => {
        const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext("2d"); const img = new Image();
        img.onload = () => { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, 0, 0); resolve(canvas.toDataURL("image/png")); };
        img.onerror = () => resolve(null);
        img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgString)));
      });

      const infoRow = (lbl, val) => '<tr><td style="padding:7px 16px 7px 0;font-size:13px;font-weight:600;color:#1e3a5f;white-space:nowrap;width:200px">' + lbl + '</td><td style="padding:7px 0;font-size:13px;color:#333">: &nbsp;' + (val || "—") + '</td></tr>';
      const graphSection = graphImgSrc ? '<img src="' + graphImgSrc + '" style="width:100%;max-width:660px;border:1px solid #e5e7eb;border-radius:6px;display:block;margin:0 auto"/>' : '<p style="color:#888;font-size:12px">Graph could not be rendered.</p>';
      const dataRows = chartData.slice(0, 30).map((row, i) => '<tr style="background:' + (i % 2 === 0 ? "#fff" : "#f9fafb") + '"><td style="padding:6px 12px;border:1px solid #e5e7eb;font-size:12px;text-align:center;color:#9ca3af">' + (i + 1) + '</td><td style="padding:6px 12px;border:1px solid #e5e7eb;font-size:12px;text-align:center;font-family:monospace;color:#1d4ed8">' + (row.xVal ?? "—") + '</td><td style="padding:6px 12px;border:1px solid #e5e7eb;font-size:12px;text-align:center;font-family:monospace;color:#be123c">' + (row.yVal ?? "—") + '</td></tr>').join("");
      const html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Calibration Graph Report</title><style>*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:40px;color:#111;background:#fff}@media print{body{margin:20px}}</style></head><body><div style="background:#1e3a5f;color:#fff;padding:14px 20px;border-radius:8px;margin-bottom:20px"><h1 style="margin:0;font-size:22px;color:#fff">Calibration Graph Report</h1><p style="margin:4px 0 0 0;font-size:13px;color:#93c5fd">' + insDetail.serialNumber + '</p></div><div style="border:1px solid #d1d5db;border-radius:6px;padding:16px 20px;background:#f8fafc;margin-bottom:20px"><table style="border-collapse:collapse;width:100%"><tbody>' + infoRow("Serial Number", insDetail.serialNumber) + infoRow("INS Model", insDetail.insModel) + infoRow("Set", selectedSet) + infoRow("X Axis Column", xColDef.label) + infoRow("Y Axis Column", yColDef.label) + infoRow("Data Points", chartData.length) + infoRow("Data Inserted By", insCreatorName || "—") + infoRow("Report Generated", reportDate) + '</tbody></table></div><hr style="border:none;border-top:2px solid #1e3a5f;margin:20px 0"/><h2 style="color:#1e3a5f;font-size:16px;margin:0 0 14px 0">Calibration Graph</h2><div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px">' + graphSection + '</div><div style="margin-top:20px;border:1px solid #d1d5db;border-radius:6px;overflow:hidden"><div style="background:#1e3a5f;color:#fff;padding:8px 16px"><span style="font-size:13px;font-weight:700">Data Points (first 30)</span></div><table style="border-collapse:collapse;width:100%"><thead><tr><th style="padding:8px 12px;border:1px solid #e5e7eb;background:#f1f5f9;font-size:12px;text-align:center">#</th><th style="padding:8px 12px;border:1px solid #e5e7eb;background:#eff6ff;font-size:12px;text-align:center;color:#1e40af">X — ' + xColDef.label + '</th><th style="padding:8px 12px;border:1px solid #e5e7eb;background:#fff1f2;font-size:12px;text-align:center;color:#be123c">Y — ' + yColDef.label + '</th></tr></thead><tbody>' + dataRows + '</tbody></table>' + (chartData.length > 30 ? '<p style="padding:8px 16px;font-size:11px;color:#9ca3af;margin:0">Showing 30 of ' + chartData.length + ' data points.</p>' : "") + '</div></body></html>';
      const win = window.open("", "_blank");
      if (!win) { alert("Popup blocked."); return; }
      win.document.write(html); win.document.close(); win.focus();
      setTimeout(() => win.print(), 900);
    } catch (err) {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      dispatch({ type: CAL_ACTIONS.SET_PDF_LOADING, payload: false });
    }
  };

  const [saveCalMsg, setSaveCalMsg] = useState({ text: "", ok: false });
  const handleSaveCalibration = async () => {
    if (!selectedINSId || !insDetail) { setSaveCalMsg({ text: "Please select an INS unit first.", ok: false }); return; }
    setSaveCalMsg({ text: "Saving calibration session...", ok: false });
    try {
      const res = await insService.saveCalibration(selectedINSId);
      setSaveCalMsg({ text: "✓ Saved by " + res.data.calibratedByName + " on " + new Date(res.data.calibratedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }), ok: true });
    } catch (err) {
      setSaveCalMsg({ text: "Failed to save: " + (err?.response?.data?.message || err.message), ok: false });
    }
    setTimeout(() => setSaveCalMsg({ text: "", ok: false }), 5000);
  };

  const handleLogout = () => { clearToken(); navigate("/"); };
  const handleModuleClick = (mod) => {
    if (mod === "calibration") return;
    if (mod === "ins") { navigate("/ins"); return; }
    if (mod === "dcdc") { navigate("/dcdc"); return; }
    if (mod === "imu") { navigate("/imu"); return; }
    if (mod === "cableHarness") { navigate("/cable-harness"); return; }
    if (mod === "approvals") { navigate("/admin", { state: { module: "approvals" } }); return; }
    if (mod === "users") { navigate("/admin", { state: { module: "users" } }); return; }
    if (mod === "vendor") { navigate("/vendor"); return; }
    if (mod === "demands") { navigate("/demands"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="calibration" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
        <div className="min-w-0 flex-1 p-4 md:p-8 overflow-x-auto md:ml-64">

          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-7 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900 flex items-center gap-2">
                <span>🔬</span> Calibration
              </h2>
              <p className="text-gray-500 text-sm mt-1">Visualise INS calibration data by column</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <button onClick={handleSaveCalibration} disabled={!selectedINSId}
                className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 transition text-sm font-semibold flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                💾 Log Calibration Session
              </button>
              <span className="text-xs text-gray-400">Records who viewed this calibration and when</span>
              {saveCalMsg.text && (
                <div className={"text-xs font-medium px-3 py-1.5 rounded-lg " + (saveCalMsg.ok ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200")}>
                  {saveCalMsg.text}
                </div>
              )}
            </div>
          </div>

          {/* STEP PROGRESS */}
          <div className="bg-white rounded-2xl shadow px-6 py-4 mb-5 flex flex-wrap gap-x-3 gap-y-2 items-center">
            <StepBadge number={1} label="Select INS"    active={!step1Done}             done={step1Done} />
            <div className="h-px w-5 bg-gray-200 hidden sm:block" />
            <StepBadge number={2} label="Select Set"    active={step1Done && !step2Done} done={step2Done} />
            <div className="h-px w-5 bg-gray-200 hidden sm:block" />
            <StepBadge number={3} label="X Axis"        active={step2Done && !step3Done} done={step3Done} />
            <div className="h-px w-5 bg-gray-200 hidden sm:block" />
            <StepBadge number={4} label="Y Axis"        active={step3Done && !step4Done} done={step4Done} />
            <div className="h-px w-5 bg-gray-200 hidden sm:block" />
            <StepBadge number={5} label="View Graph"    active={step4Done} done={step4Done && chartData.length > 0} />
          </div>

          {/* STEP 1 — SELECT INS */}
          <div className="bg-white rounded-2xl shadow p-6 mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className={"w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold " + (step1Done ? "bg-green-100 text-green-700" : "bg-blue-900 text-white")}>
                {step1Done ? "✓" : "1"}
              </div>
              <h3 className="font-bold text-gray-800">Select INS Unit</h3>
            </div>
            {loadingINS ? (
              <p className="text-sm text-gray-400 animate-pulse">Loading INS units…</p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <select value={selectedINSId}
                  onChange={(e) => dispatch({ type: CAL_ACTIONS.SET_SELECTED_INS, payload: e.target.value })}
                  className="w-full sm:w-80 border border-gray-200 p-3 rounded-xl text-sm focus:ring-2 focus:ring-blue-400 outline-none bg-gray-50">
                  <option value="">— Select INS Unit —</option>
                  {insList.map((ins) => (
                    <option key={ins._id} value={ins._id}>{ins.serialNumber}</option>
                  ))}
                </select>
                {loadingDetail && <span className="text-xs text-blue-500 animate-pulse">Loading details…</span>}
                {insDetail && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1.5 rounded-lg font-semibold">
                      {insDetail.serialNumber} · {insDetail.sets?.length || 0} set(s)
                    </span>
                    {insCreatorName && (
                      <span className="text-xs bg-purple-50 border border-purple-200 text-purple-700 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1">
                        <span>👤</span> Inserted by: {insCreatorName}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* STEP 2 — SELECT SET */}
          {insDetail && (
            <div className="bg-white rounded-2xl shadow p-6 mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className={"w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold " + (step2Done ? "bg-green-100 text-green-700" : "bg-blue-900 text-white")}>
                  {step2Done ? "✓" : "2"}
                </div>
                <h3 className="font-bold text-gray-800">Select Data Set</h3>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <select value={selectedSet} onChange={(e) => setSelectedSet(e.target.value)}
                  className="w-full sm:w-80 border border-gray-200 p-3 rounded-xl text-sm focus:ring-2 focus:ring-blue-400 outline-none bg-gray-50">
                  <option value="">— Select Set —</option>
                  {(insDetail.sets || []).map((s) => (
                    <option key={s.setName} value={s.setName}>{s.setName}</option>
                  ))}
                </select>
                {loadingSetReadings && (
                  <span className="text-xs text-blue-500 flex items-center gap-1 animate-pulse">
                    <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Loading set data…
                  </span>
                )}
                {setReadings && setReadings.length > 0 && (
                  <span className="text-xs bg-green-50 border border-green-200 text-green-700 px-3 py-1.5 rounded-lg font-semibold">
                    {setReadings.length} rows · {availableCols.length} columns available
                  </span>
                )}
                {setReadings && setReadings.length === 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-1.5 rounded-lg font-semibold">
                      ⚠️ No data found — files may still be processing
                    </span>
                    <button
                      onClick={() => {
                        delete readingsCacheRef.current[selectedSet];
                        setSetReadings(null);
                        setLoadingSetReadings(true);
                        insService
                          .getSetReadings(selectedINSId, selectedSet)
                          .then((res) => {
                            const readings = res.data.readings || [];
                            readingsCacheRef.current[selectedSet] = readings;
                            setSetReadings(readings);
                          })
                          .catch(() => {
                            readingsCacheRef.current[selectedSet] = [];
                            setSetReadings([]);
                          })
                          .finally(() => setLoadingSetReadings(false));
                      }}
                      className="text-xs bg-white border border-gray-300 text-gray-600 px-2.5 py-1.5 rounded-lg hover:bg-gray-50 transition font-medium"
                    >
                      🔄 Retry
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3 & 4 — SELECT X AND Y COLUMNS */}
          {step2Done && setReadings && setReadings.length > 0 && (
            <div className="bg-white rounded-2xl shadow p-6 mb-4">
              <div className="flex items-center gap-3 mb-5">
                <div className={"w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold " + (step4Done ? "bg-green-100 text-green-700" : "bg-blue-900 text-white")}>
                  {step4Done ? "✓" : "3"}
                </div>
                <h3 className="font-bold text-gray-800">Select Axis Columns</h3>
                <span className="text-xs text-gray-400">from set: <strong>{selectedSet}</strong></span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* X Axis */}
                <div className="rounded-xl border-2 border-indigo-100 bg-indigo-50/30 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">X</span>
                    </div>
                    <label className="text-xs font-bold uppercase tracking-widest text-indigo-700">X Axis Column</label>
                    {step3Done && <span className="ml-auto text-green-500 text-sm font-bold">✓</span>}
                  </div>
                  <select value={xAxis.colNo}
                    onChange={(e) => dispatch({ type: CAL_ACTIONS.SET_X_AXIS, payload: { setName: selectedSet, colNo: e.target.value } })}
                    className="w-full border border-indigo-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 outline-none bg-white">
                    <option value="">— Select X Column —</option>
                    {availableCols.map((col) => (
                      <option key={col.no} value={col.no}>{col.label}</option>
                    ))}
                  </select>
                  {xColDef && <p className="text-xs text-indigo-600 mt-2 font-semibold">✓ {xColDef.label}</p>}
                </div>

                {/* Y Axis */}
                <div className="rounded-xl border-2 border-red-100 bg-red-50/30 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">Y</span>
                    </div>
                    <label className="text-xs font-bold uppercase tracking-widest text-red-600">Y Axis Column</label>
                    {step4Done && <span className="ml-auto text-green-500 text-sm font-bold">✓</span>}
                  </div>
                  <select value={yAxis.colNo}
                    onChange={(e) => dispatch({ type: CAL_ACTIONS.SET_Y_AXIS, payload: { setName: selectedSet, colNo: e.target.value } })}
                    className="w-full border border-red-200 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-red-400 outline-none bg-white">
                    <option value="">— Select Y Column —</option>
                    {availableCols.map((col) => (
                      <option key={col.no} value={col.no}>{col.label}</option>
                    ))}
                  </select>
                  {yColDef && <p className="text-xs text-red-500 mt-2 font-semibold">✓ {yColDef.label}</p>}
                </div>
              </div>

              {step4Done && (
                <div className="mt-4 pt-4 border-t flex flex-wrap gap-2 items-center text-xs">
                  <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-1 rounded font-semibold">X: {xColDef?.label}</span>
                  <span className="text-gray-300">vs</span>
                  <span className="bg-red-50 border border-red-200 text-red-600 px-2 py-1 rounded font-semibold">Y: {yColDef?.label}</span>
                  {chartData.length > 0 && (
                    <span className="bg-gray-100 border border-gray-200 text-gray-600 px-2 py-1 rounded">{chartData.length} data points</span>
                  )}
                  {chartData.length > 0 && (
                    <button onClick={handleDownloadPDF} disabled={pdfLoading}
                      className="ml-auto bg-blue-900 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-blue-800 transition disabled:opacity-50">
                      {pdfLoading ? "Generating…" : "📄 Download PDF"}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 5 — GRAPH */}
          {step2Done && (
            <CalibrationGraph chartData={chartData} xDef={xColDef} yDef={yColDef} setName={selectedSet} />
          )}

          {/* DATA PREVIEW TABLE */}
          {chartData.length > 0 && xColDef && yColDef && (
            <div className="bg-white rounded-2xl shadow mt-5 overflow-x-auto">
              <div className="px-5 py-4 border-b flex items-center justify-between">
                <h3 className="font-bold text-gray-700 text-sm">
                  Data Preview
                  <span className="text-xs font-normal text-gray-400 ml-2">
                    ({selectedSet} · {xColDef.label} vs {yColDef.label})
                  </span>
                </h3>
                <span className="text-xs text-gray-400">First 20 of {chartData.length} rows</span>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold border-r text-xs text-gray-500 uppercase tracking-wide w-12">Row</th>
                    <th className="px-4 py-3 text-center font-semibold border-r bg-indigo-50 text-indigo-800 text-xs uppercase tracking-wide">X — {xColDef.label}</th>
                    <th className="px-4 py-3 text-center font-semibold text-xs text-red-700 bg-red-50 uppercase tracking-wide">Y — {yColDef.label}</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.slice(0, 20).map((row, i) => (
                    <tr key={i} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-400 text-xs border-r">{i + 1}</td>
                      <td className="px-4 py-2 text-center border-r font-mono text-indigo-700 text-sm">
                        {row.xVal != null ? parseFloat(row.xVal).toFixed(6) : "—"}
                      </td>
                      <td className="px-4 py-2 text-center font-mono text-red-600 text-sm">
                        {row.yVal != null ? parseFloat(row.yVal).toFixed(6) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* EMPTY STATE */}
          {!selectedINSId && !loadingINS && (
            <div className="mt-6 text-center py-16 text-gray-400 bg-white rounded-2xl shadow">
              <p className="text-5xl mb-3">🔬</p>
              <p className="text-lg font-semibold text-gray-600">No INS selected</p>
              <p className="text-sm mt-1">Select an INS unit above to begin.</p>
              {insList.length === 0 && (
                <button onClick={() => navigate("/create-ins")}
                  className="mt-4 bg-blue-900 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-800 transition">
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
