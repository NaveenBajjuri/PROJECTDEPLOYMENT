// ============================================================
// src/pages/CalibrationPage.js — CALIBRATION MODULE (v3)
// Features:
//   - Select INS unit (shared)
//   - X Axis: independently select Set → Column No
//   - Y Axis: independently select Set → Column No
//   - Graph rendered based on selected X and Y column values
//   - Readings fetched on-demand from backend (data lives on disk)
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

// All possible columns in an INS reading row (in display order)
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

const GRAPH_COLORS = ["#6366f1", "#ef4444"];

// Helper: get available columns from a set's readings
function getAvailableCols(readings) {
  if (!readings || readings.length === 0) return INS_COLUMNS;
  return INS_COLUMNS.filter((col) =>
    readings.some((r) => r[col.key] !== null && r[col.key] !== undefined)
  );
}

// --- Axis Selector Panel --------------------------------------
function AxisSelector({
  label,
  color,
  insDetail,
  loadingDetail,
  value,
  onChange,
  setReadingsCache,
}) {
  const { setName, colNo } = value;

  // Use cached readings if available, otherwise show all columns
  const cachedReadings = setName ? setReadingsCache[setName] || [] : [];
  const availableCols = useMemo(() => getAvailableCols(cachedReadings), [cachedReadings]);

  const isX = color === "x";
  const borderClass = isX ? "border-blue-200" : "border-green-200";
  const ringClass = isX ? "focus:ring-blue-700" : "focus:ring-green-700";
  const borderSelect = isX ? "border-blue-300" : "border-green-300";
  const labelColor = isX ? "text-blue-800" : "text-green-800";
  const badgeBg = isX
    ? "bg-blue-50 border-blue-200 text-blue-700"
    : "bg-green-50 border-green-200 text-green-700";

  const handleSetChange = (e) => onChange({ setName: e.target.value, colNo: "" });
  const handleColChange = (e) => onChange({ setName, colNo: e.target.value });

  return (
    <div className={`flex-1 rounded-xl border-2 ${borderClass} bg-white p-4 shadow-sm min-w-0`}>
      <p className={`text-xs font-bold uppercase tracking-widest mb-3 ${labelColor}`}>
        {label} Axis
      </p>

      <div className="flex flex-col gap-3">
        {/* SET */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
            Set
          </label>
          {loadingDetail ? (
            <p className="text-xs text-gray-400 py-2">Loading sets...</p>
          ) : (
            <select
              value={setName}
              onChange={handleSetChange}
              disabled={!insDetail}
              className={`w-full border ${borderSelect} p-2.5 rounded-lg text-sm focus:ring-2 ${ringClass} outline-none bg-gray-50 disabled:opacity-40`}
            >
              <option value="">— Select Set —</option>
              {(insDetail?.sets || []).map((s) => (
                <option key={s.setName} value={s.setName}>
                  {s.setName}
                </option>
              ))}
            </select>
          )}
          {cachedReadings.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">{cachedReadings.length} rows in this set</p>
          )}
        </div>

        {/* COLUMN NO */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
            Column No
          </label>
          <select
            value={colNo}
            onChange={handleColChange}
            disabled={!setName}
            className={`w-full border ${borderSelect} p-2.5 rounded-lg text-sm focus:ring-2 ${ringClass} outline-none bg-gray-50 disabled:opacity-40`}
          >
            <option value="">— Select Column —</option>
            {availableCols.map((col) => (
              <option key={col.no} value={col.no}>
                {col.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Badge summary */}
      {setName && colNo && (
        <div
          className={`mt-3 text-xs px-2 py-1 rounded border font-semibold inline-block ${badgeBg}`}
        >
          {setName} › {availableCols.find((c) => c.no === parseInt(colNo))?.label || `Col ${colNo}`}
        </div>
      )}
    </div>
  );
}

// --- Calibration Graph ----------------------------------------
function CalibrationGraph({ chartData, xDef, yDef }) {
  if (!chartData || chartData.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow p-5 sm:p-8 text-center">
        <p className="text-4xl mb-3">📊</p>
        <p className="text-gray-400 text-sm">
          No data to display. Configure the X and Y axis selectors above.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow">
      <h3 className="text-lg font-bold text-gray-700 mb-1">Calibration Graph</h3>
      <p className="text-sm text-gray-400 mb-4">
        X = <strong>{xDef.label}</strong> &nbsp;|&nbsp; Y = <strong>{yDef.label}</strong>
      </p>
      <ResponsiveContainer width="100%" height={360}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="xVal"
            label={{ value: xDef.label, position: "insideBottom", offset: -20 }}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => parseFloat(v).toFixed(4)}
          />
          <YAxis
            label={{ value: yDef.label, angle: -90, position: "insideLeft", offset: 10 }}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => parseFloat(v).toFixed(4)}
          />
          <Tooltip
            formatter={(value) => [
              value !== undefined ? parseFloat(value).toFixed(4) : "—",
              yDef.label,
            ]}
            labelFormatter={(label) => `${xDef.label}: ${parseFloat(label).toFixed(4)}`}
          />
          <Legend verticalAlign="top" height={36} />
          <Line
            type="monotone"
            dataKey="yVal"
            name={yDef.label}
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

// --- MAIN COMPONENT -------------------------------------------
function CalibrationPage() {
  const navigate = useNavigate();
  const isAdmin = getRoleFromToken() === "Admin";

  const [state, dispatch] = useReducer(calibrationReducer, calibrationInitialState);
  const {
    user,
    insList,
    loadingINS,
    selectedINSId,
    insDetail,
    loadingDetail,
    xAxis,
    yAxis,
    chartData,
    pdfLoading,
  } = state;

  // Cache of setName → parsed readings[], fetched from backend on demand
  const [setReadingsCache, setSetReadingsCache] = useState({});
  // Ref mirrors state so fetchSetReadings guard never uses a stale closure
  const setReadingsCacheRef = useRef({});

  useEffect(() => {
    profileService
      .getMe()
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

  // When INS selection changes, fetch its detail and clear cache
  useEffect(() => {
    if (!selectedINSId) {
      dispatch({ type: CAL_ACTIONS.SET_INS_DETAIL, payload: null });
      dispatch({ type: CAL_ACTIONS.SET_X_AXIS, payload: { setName: "", colNo: "" } });
      dispatch({ type: CAL_ACTIONS.SET_Y_AXIS, payload: { setName: "", colNo: "" } });
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      setSetReadingsCache({});
      return;
    }
    dispatch({ type: CAL_ACTIONS.SET_LOADING_DETAIL, payload: true });
    dispatch({ type: CAL_ACTIONS.SET_X_AXIS, payload: { setName: "", colNo: "" } });
    dispatch({ type: CAL_ACTIONS.SET_Y_AXIS, payload: { setName: "", colNo: "" } });
    dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
    setSetReadingsCache({});
    setReadingsCacheRef.current = {};
    api
      .get(`/api/ins/${selectedINSId}`)
      .then((res) => dispatch({ type: CAL_ACTIONS.SET_INS_DETAIL, payload: res.data }))
      .catch(() => dispatch({ type: CAL_ACTIONS.SET_INS_DETAIL, payload: null }))
      .finally(() => dispatch({ type: CAL_ACTIONS.SET_LOADING_DETAIL, payload: false }));
  }, [selectedINSId]);

  // Fetch readings for a set from backend if not yet cached
  const fetchSetReadings = async (insId, setName) => {
    if (!insId || !setName) return;
    // Use ref for guard to avoid stale closure
    if (setReadingsCacheRef.current[setName] !== undefined) return;
    // Mark immediately to prevent duplicate fetches
    setReadingsCacheRef.current = { ...setReadingsCacheRef.current, [setName]: null };
    try {
      const res = await insService.getSetReadings(insId, setName);
      const readings = res.data.readings || [];
      setReadingsCacheRef.current = { ...setReadingsCacheRef.current, [setName]: readings };
      setSetReadingsCache((prev) => ({ ...prev, [setName]: readings }));
    } catch (err) {
      console.error("fetchSetReadings failed for", setName, err);
      setReadingsCacheRef.current = { ...setReadingsCacheRef.current, [setName]: [] };
      setSetReadingsCache((prev) => ({ ...prev, [setName]: [] }));
    }
  };

  // When X set changes, pre-fetch its readings
  useEffect(() => {
    if (xAxis.setName && selectedINSId) fetchSetReadings(selectedINSId, xAxis.setName);
  }, [xAxis.setName, selectedINSId]);

  // When Y set changes, pre-fetch its readings
  useEffect(() => {
    if (yAxis.setName && selectedINSId) fetchSetReadings(selectedINSId, yAxis.setName);
  }, [yAxis.setName, selectedINSId]);

  // Rebuild chart when x/y axis selections change and readings are available
  useEffect(() => {
    if (!insDetail || !xAxis.setName || !xAxis.colNo || !yAxis.setName || !yAxis.colNo) {
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      return;
    }

    const xReadings = setReadingsCache[xAxis.setName];
    const yReadings = setReadingsCache[yAxis.setName];

    // Wait until both sets' readings are fetched
    if (!xReadings || !yReadings) {
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      return;
    }

    if (!xReadings.length || !yReadings.length) {
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      return;
    }

    const xKey = INS_COLUMNS.find((c) => c.no === parseInt(xAxis.colNo))?.key;
    const yKey = INS_COLUMNS.find((c) => c.no === parseInt(yAxis.colNo))?.key;

    if (!xKey || !yKey) {
      dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: [] });
      return;
    }

    // Zip rows by index (same set or different sets)
    const len = Math.min(xReadings.length, yReadings.length);
    const points = [];
    for (let i = 0; i < len; i++) {
      const xVal = xReadings[i][xKey];
      const yVal = yReadings[i][yKey];
      if (xVal !== null && xVal !== undefined && yVal !== null && yVal !== undefined) {
        points.push({
          xVal: parseFloat(xVal.toFixed(4)),
          yVal: parseFloat(yVal.toFixed(4)),
        });
      }
    }
    points.sort((a, b) => a.xVal - b.xVal);
    dispatch({ type: CAL_ACTIONS.SET_CHART_DATA, payload: points });
  }, [insDetail, xAxis, yAxis, setReadingsCache]);

  // -- DOWNLOAD PDF WITH GRAPH --------------------------------
  const handleDownloadPDF = async () => {
    if (!insDetail || !xColDef || !yColDef || chartData.length === 0) {
      alert("Please configure the graph with data before downloading.");
      return;
    }
    dispatch({ type: CAL_ACTIONS.SET_PDF_LOADING, payload: true });
    try {
      const reportDate = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

      // -- Build SVG graph from chartData ---------------------
      const W = 660,
        H = 280,
        padL = 65,
        padB = 50,
        padT = 30,
        padR = 25;
      const iW = W - padL - padR,
        iH = H - padT - padB;
      const n = chartData.length;

      const xVals = chartData.map((d) => d.xVal);
      const yVals = chartData.map((d) => d.yVal);
      const xMin = Math.min(...xVals),
        xMax = Math.max(...xVals);
      const yMin = Math.min(...yVals),
        yMax = Math.max(...yVals);
      const xRange = xMax - xMin || 1;
      const yRange = yMax - yMin || 1;

      const toSvgX = (v) => padL + ((v - xMin) / xRange) * iW;
      const toSvgY = (v) => padT + iH - ((v - yMin) / yRange) * iH;

      // Axes
      const axisLines = `
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + iH}" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="${padL}" y1="${padT + iH}" x2="${padL + iW}" y2="${padT + iH}" stroke="#94a3b8" stroke-width="1.5"/>`;

      // Grid lines + Y labels
      let yGrid = "",
        yLabels = "";
      for (let i = 0; i <= 5; i++) {
        const v = yMin + (yRange * i) / 5;
        const y = toSvgY(v);
        yGrid += `<line x1="${padL}" y1="${y}" x2="${padL + iW}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
        yLabels += `<text x="${padL - 8}" y="${y + 4}" font-size="10" text-anchor="end" fill="#64748b">${v.toFixed(2)}</text>`;
      }

      // X labels
      let xLabels = "";
      const xStep = Math.max(1, Math.floor(n / 8));
      for (let i = 0; i < n; i += xStep) {
        const x = toSvgX(chartData[i].xVal);
        xLabels += `<text x="${x}" y="${padT + iH + 18}" font-size="10" text-anchor="middle" fill="#64748b">${chartData[i].xVal}</text>`;
      }

      // Polyline + dots
      const pts = chartData.map((d) => `${toSvgX(d.xVal)},${toSvgY(d.yVal)}`).join(" ");
      const polyline = `<polyline points="${pts}" fill="none" stroke="#6366f1" stroke-width="2.5" stroke-linejoin="round"/>`;
      const dots = chartData
        .map(
          (d) => `<circle cx="${toSvgX(d.xVal)}" cy="${toSvgY(d.yVal)}" r="3.5" fill="#6366f1"/>`
        )
        .join("");

      // Axis labels
      const xAxisLabel = `<text x="${padL + iW / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="#374151" font-weight="600">${xColDef.label}</text>`;
      const yAxisLabel = `<text x="${10}" y="${padT + iH / 2}" font-size="11" text-anchor="middle" fill="#374151" font-weight="600" transform="rotate(-90,10,${padT + iH / 2})">${yColDef.label}</text>`;

      const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="background:#fff">
        <rect width="${W}" height="${H}" fill="white"/>
        ${yGrid}${axisLines}${polyline}${dots}${yLabels}${xLabels}${xAxisLabel}${yAxisLabel}
      </svg>`;

      // Convert SVG → PNG via canvas
      const graphImgSrc = await new Promise((resolve) => {
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, W, H);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = () => resolve(null);
        img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgString)));
      });

      const infoRow = (label, value) =>
        `<tr>
           <td style="padding:7px 16px 7px 0;font-size:13px;font-weight:600;color:#1e3a5f;white-space:nowrap;vertical-align:top;width:200px">${label}</td>
           <td style="padding:7px 0;font-size:13px;color:#333;vertical-align:top">: &nbsp;${value || "—"}</td>
         </tr>`;

      const graphSection = graphImgSrc
        ? `<img src="${graphImgSrc}" style="width:100%;max-width:660px;border:1px solid #e5e7eb;border-radius:6px;display:block;margin:0 auto"/>`
        : `<p style="color:#888;font-size:12px;font-style:italic">Graph could not be rendered.</p>`;

      const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Calibration Graph Report</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; margin: 40px; color: #111; background: #fff; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div style="background:#1e3a5f;color:#fff;padding:14px 20px;border-radius:8px;margin-bottom:20px">
    <h1 style="margin:0;font-size:22px;color:#fff">Calibration Graph Report</h1>
    <p style="margin:4px 0 0 0;font-size:13px;color:#93c5fd">${insDetail.serialNumber}</p>
  </div>

  <div style="border:1px solid #d1d5db;border-radius:6px;padding:16px 20px;background:#f8fafc;margin-bottom:20px">
    <table style="border-collapse:collapse;width:100%">
      <tbody>
        ${infoRow("Serial Number", insDetail.serialNumber)}
        ${infoRow("INS Model", insDetail.insModel)}
        ${infoRow("Scenario", insDetail.scenario || "Not specified")}
        ${infoRow("X Axis — Set", xAxis.setName)}
        ${infoRow("X Axis — Column", xColDef.label)}
        ${infoRow("Y Axis — Set", yAxis.setName)}
        ${infoRow("Y Axis — Column", yColDef.label)}
        ${infoRow("Data Points", chartData.length)}
        ${infoRow("Report Generated", reportDate)}
      </tbody>
    </table>
  </div>

  <hr style="border:none;border-top:2px solid #1e3a5f;margin:20px 0"/>

  <h2 style="color:#1e3a5f;font-size:16px;margin:0 0 4px 0">Calibration Graph</h2>
  <p style="color:#64748b;font-size:12px;margin:0 0 14px 0">
    X-axis: <strong>${xColDef.label}</strong> (${xAxis.setName}) &nbsp;·&nbsp;
    Y-axis: <strong>${yColDef.label}</strong> (${yAxis.setName})
  </p>
  <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px">
    ${graphSection}
  </div>

  <div style="margin-top:20px;border:1px solid #d1d5db;border-radius:6px;overflow:hidden">
    <div style="background:#1e3a5f;color:#fff;padding:8px 16px">
      <span style="font-size:13px;font-weight:700">Data Points (first 30)</span>
    </div>
    <table style="border-collapse:collapse;width:100%">
      <thead>
        <tr>
          <th style="padding:8px 12px;border:1px solid #e5e7eb;background:#f1f5f9;font-size:12px;text-align:center;color:#374151">#</th>
          <th style="padding:8px 12px;border:1px solid #e5e7eb;background:#eff6ff;font-size:12px;text-align:center;color:#1e40af">X — ${xColDef.label}</th>
          <th style="padding:8px 12px;border:1px solid #e5e7eb;background:#f0fdf4;font-size:12px;text-align:center;color:#166534">Y — ${yColDef.label}</th>
        </tr>
      </thead>
      <tbody>
        ${chartData
          .slice(0, 30)
          .map(
            (row, i) =>
              `<tr style="background:${i % 2 === 0 ? "#fff" : "#f9fafb"}">
             <td style="padding:6px 12px;border:1px solid #e5e7eb;font-size:12px;text-align:center;color:#9ca3af">${i + 1}</td>
             <td style="padding:6px 12px;border:1px solid #e5e7eb;font-size:12px;text-align:center;font-family:monospace;color:#1d4ed8">${row.xVal ?? "—"}</td>
             <td style="padding:6px 12px;border:1px solid #e5e7eb;font-size:12px;text-align:center;font-family:monospace;color:#15803d">${row.yVal ?? "—"}</td>
           </tr>`
          )
          .join("")}
      </tbody>
    </table>
    ${chartData.length > 30 ? `<p style="padding:8px 16px;font-size:11px;color:#9ca3af;margin:0">Showing 30 of ${chartData.length} data points.</p>` : ""}
  </div>
</body>
</html>`;

      const win = window.open("", "_blank");
      if (!win) {
        alert("Popup blocked. Please allow popups for PDF download.");
        return;
      }
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => {
        win.print();
      }, 900);
    } catch (err) {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      dispatch({ type: CAL_ACTIONS.SET_PDF_LOADING, payload: false });
    }
  };

  const [saveCalMsg, setSaveCalMsg] = useState({ text: "", ok: false });

  const handleSaveCalibration = async () => {
    if (!selectedINSId || !insDetail) {
      setSaveCalMsg({ text: "Please select an INS unit first.", ok: false });
      return;
    }
    setSaveCalMsg({ text: "Saving calibration session...", ok: false });
    try {
      const res = await insService.saveCalibration(selectedINSId);
      setSaveCalMsg({
        text: `✓ Calibration session saved by ${res.data.calibratedByName} on ${new Date(res.data.calibratedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}`,
        ok: true,
      });
    } catch (err) {
      setSaveCalMsg({
        text: "Failed to save: " + (err?.response?.data?.message || err.message),
        ok: false,
      });
    }
    setTimeout(() => setSaveCalMsg({ text: "", ok: false }), 5000);
  };

  const handleLogout = () => {
    clearToken();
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
      navigate("/admin", { state: { module: "approvals" } });
      return;
    }
    if (mod === "users") {
      navigate("/admin", { state: { module: "users" } });
      return;
    }
    if (mod === "vendor") {
      navigate("/vendor");
      return;
    }
    if (mod === "demands") {
      navigate("/demands");
      return;
    }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  const xColDef = INS_COLUMNS.find((c) => c.no === parseInt(xAxis.colNo)) || null;
  const yColDef = INS_COLUMNS.find((c) => c.no === parseInt(yAxis.colNo)) || null;

  // Loading state: we're waiting for readings from the server
  const awaitingReadings =
    (xAxis.setName && setReadingsCache[xAxis.setName] === undefined) ||
    (yAxis.setName && setReadingsCache[yAxis.setName] === undefined);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="calibration" onModuleClick={handleModuleClick} isAdmin={isAdmin} />

        <div className="min-w-0 flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto md:ml-64">
          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900 flex items-center gap-2">
                <span>🔬</span> Calibration
              </h2>
              <p className="text-gray-500 text-sm mt-1">Visualise INS calibration data by column</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex flex-col gap-1">
                <button
                  onClick={handleSaveCalibration}
                  disabled={!selectedINSId}
                  className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 transition text-sm font-semibold flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  &#x1F4BE; Log Calibration Session
                </button>
                <span className="text-xs text-gray-400">
                  Records who viewed this calibration and when
                </span>
              </div>
              {saveCalMsg.text && (
                <div
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg ${saveCalMsg.ok ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}
                >
                  {saveCalMsg.text}
                </div>
              )}
            </div>
          </div>

          {/* -- CONFIGURE PANEL --------------------------------- */}
          <div className="bg-white rounded-xl shadow p-5 mb-6">
            <h3 className="font-bold text-gray-700 mb-5 flex items-center gap-2">
              <span>⚙️</span> Configure Graph
            </h3>

            {/* Step 1: INS UNIT (shared) */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                INS Unit
              </label>
              {loadingINS ? (
                <p className="text-xs text-gray-400 py-2">Loading INS list...</p>
              ) : (
                <select
                  value={selectedINSId}
                  onChange={(e) =>
                    dispatch({ type: CAL_ACTIONS.SET_SELECTED_INS, payload: e.target.value })
                  }
                  className="w-full sm:w-72 border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none bg-gray-50"
                >
                  <option value="">— Select INS —</option>
                  {insList.map((ins) => (
                    <option key={ins._id} value={ins._id}>
                      {ins.serialNumber}
                    </option>
                  ))}
                </select>
              )}
              {insDetail && (
                <span className="ml-0 sm:ml-3 text-xs bg-blue-50 border border-blue-200 text-blue-700 px-2 py-1 rounded font-semibold inline-block mt-2 sm:mt-0">
                  {insDetail.serialNumber} &nbsp;·&nbsp; {insDetail.sets?.length || 0} set(s)
                </span>
              )}
            </div>

            <div className="border-t mb-5" />

            {/* Step 2: X and Y axis selectors */}
            <div className="flex flex-col sm:flex-row gap-4 items-stretch">
              <AxisSelector
                label="X"
                color="x"
                insDetail={insDetail}
                loadingDetail={loadingDetail}
                value={xAxis}
                onChange={(val) => dispatch({ type: CAL_ACTIONS.SET_X_AXIS, payload: val })}
                setReadingsCache={setReadingsCache}
              />

              <div className="flex items-center justify-center px-1">
                <span className="text-2xl text-gray-200 font-bold select-none hidden sm:block">
                  ↔
                </span>
                <span className="text-2xl text-gray-200 font-bold select-none block sm:hidden">
                  ↕
                </span>
              </div>

              <AxisSelector
                label="Y"
                color="y"
                insDetail={insDetail}
                loadingDetail={loadingDetail}
                value={yAxis}
                onChange={(val) => dispatch({ type: CAL_ACTIONS.SET_Y_AXIS, payload: val })}
                setReadingsCache={setReadingsCache}
              />
            </div>

            {/* Loading indicator while fetching readings */}
            {awaitingReadings && (xAxis.setName || yAxis.setName) && (
              <div className="mt-4 text-xs text-blue-600 flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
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
                Loading readings from server…
              </div>
            )}

            {/* Summary strip */}
            {xColDef && yColDef && (
              <div className="mt-5 pt-4 border-t flex flex-wrap gap-2 text-xs">
                <span className="bg-blue-50 border border-blue-200 text-blue-700 px-2 py-1 rounded font-semibold">
                  X: {xAxis.setName} › {xColDef.label}
                </span>
                <span className="text-gray-300 flex items-center">→</span>
                <span className="bg-green-50 border border-green-200 text-green-700 px-2 py-1 rounded font-semibold">
                  Y: {yAxis.setName} › {yColDef.label}
                </span>
                {chartData.length > 0 && (
                  <span className="bg-gray-100 border border-gray-200 text-gray-600 px-2 py-1 rounded">
                    {chartData.length} data points
                  </span>
                )}
              </div>
            )}
          </div>

          {/* -- DATA PREVIEW TABLE ------------------------------ */}
          {chartData.length > 0 && xColDef && yColDef && (
            <div className="bg-white rounded-xl shadow mb-6 overflow-x-auto">
              <div className="px-5 py-4 border-b">
                <h3 className="font-bold text-gray-700">
                  Data Preview &nbsp;
                  <span className="text-sm font-normal text-gray-400">
                    ({xAxis.setName} › {xColDef.label} vs {yAxis.setName} › {yColDef.label})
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
                      Y — {yColDef.label}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.slice(0, 20).map((row, i) => (
                    <tr key={i} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-400 text-xs border-r">{i + 1}</td>
                      <td className="px-4 py-2 text-center border-r font-mono text-blue-700 text-sm">
                        {row.xVal != null ? parseFloat(row.xVal).toFixed(4) : "—"}
                      </td>
                      <td className="px-4 py-2 text-center font-mono text-green-700 text-sm">
                        {row.yVal != null ? parseFloat(row.yVal).toFixed(4) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {chartData.length > 20 && (
                <p className="text-xs text-gray-400 px-5 py-3">
                  Showing first 20 of {chartData.length} rows. Graph uses all rows.
                </p>
              )}
            </div>
          )}

          {/* -- GRAPH ------------------------------------------- */}
          <CalibrationGraph chartData={chartData} xDef={xColDef} yDef={yColDef} />

          {/* Empty state */}
          {!selectedINSId && !loadingINS && (
            <div className="mt-6 text-center py-16 text-gray-400">
              <p className="text-5xl mb-3">🔬</p>
              <p className="text-lg font-semibold">No INS selected</p>
              <p className="text-sm mt-1">
                Select an INS unit from the dropdown above to begin visualising calibration data.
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
