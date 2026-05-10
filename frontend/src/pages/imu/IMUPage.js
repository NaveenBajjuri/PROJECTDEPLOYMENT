// ============================================================
// src/pages/IMUPage.js — IMU LIST PAGE
// REFACTORED: useReducer + deviceListReducer, service layer only
// ============================================================
import React, { useEffect, useReducer, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import imuService from "../../services/imuService";
import { profileService } from "../../services/profileService";
import {
  deviceListReducer,
  deviceListInitialState,
  DEVICE_LIST_ACTIONS,
} from "../../reducers/deviceListReducer";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { clearToken, getRoleFromToken } from "../../utils/tokenUtils";
import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
} from "recharts";

const IMU_LIST_COLS = [
  { key: "accelX", label: "AX (m/s²)" },
  { key: "accelY", label: "AY (m/s²)" },
  { key: "accelZ", label: "AZ (m/s²)" },
  { key: "gyroX", label: "GX (°/s)" },
  { key: "gyroY", label: "GY (°/s)" },
  { key: "gyroZ", label: "GZ (°/s)" },
  { key: "magX", label: "MX (µT)" },
  { key: "magY", label: "MY (µT)" },
  { key: "magZ", label: "MZ (µT)" },
  { key: "errCount", label: "ERR_CNT" },
];

const IMU_GRAPH_DEFS = [
  {
    title: "Accelerometer — AX, AY, AZ vs Test Point",
    lines: [
      { dataKey: "accelX", name: "AX (m/s²)", color: "#6366f1" },
      { dataKey: "accelY", name: "AY (m/s²)", color: "#8b5cf6" },
      { dataKey: "accelZ", name: "AZ (m/s²)", color: "#a855f7" },
    ],
  },
  {
    title: "Gyroscope — GX, GY, GZ vs Test Point",
    lines: [
      { dataKey: "gyroX", name: "GX (°/s)", color: "#ef4444" },
      { dataKey: "gyroY", name: "GY (°/s)", color: "#f97316" },
      { dataKey: "gyroZ", name: "GZ (°/s)", color: "#eab308" },
    ],
  },
  {
    title: "Magnetometer — MX, MY, MZ vs Test Point",
    lines: [
      { dataKey: "magX", name: "MX (µT)", color: "#14b8a6" },
      { dataKey: "magY", name: "MY (µT)", color: "#0891b2" },
      { dataKey: "magZ", name: "MZ (µT)", color: "#0e7490" },
    ],
  },
];

function buildChartData(readings) {
  return (readings || []).map((r) => ({
    testPoint: r.testPoint,
    accelX: r.accelX,
    accelY: r.accelY,
    accelZ: r.accelZ,
    gyroX: r.gyroX,
    gyroY: r.gyroY,
    gyroZ: r.gyroZ,
    magX: r.magX,
    magY: r.magY,
    magZ: r.magZ,
  }));
}

// -- Renders a chart to canvas and returns dataURL --
// eslint-disable-next-line no-unused-vars
function chartToImage(graphDef, chartData) {
  return new Promise((resolve) => {
    const div = document.createElement("div");
    div.style.cssText =
      "position:fixed;top:-9999px;left:-9999px;width:700px;height:320px;background:#fff";
    document.body.appendChild(div);

    const React2 = require("react");
    // eslint-disable-next-line no-unused-vars
    const ReactDOM = require("react-dom");
    const { createRoot } = require("react-dom/client");

    const root = createRoot(div);
    root.render(
      React2.createElement(
        ResponsiveContainer,
        { width: 700, height: 300 },
        React2.createElement(
          LineChart,
          { data: chartData, margin: { top: 10, right: 20, left: 0, bottom: 30 } },
          React2.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "#f0f0f0" }),
          React2.createElement(XAxis, { dataKey: "testPoint" }),
          React2.createElement(YAxis, null),
          React2.createElement(Tooltip, null),
          React2.createElement(Legend, { verticalAlign: "top", height: 36 }),
          ...graphDef.lines.map((l) =>
            React2.createElement(Line, {
              key: l.dataKey,
              type: "monotone",
              dataKey: l.dataKey,
              name: l.name,
              stroke: l.color,
              strokeWidth: 2,
              dot: { r: 3 },
              connectNulls: false,
            })
          )
        )
      )
    );

    setTimeout(() => {
      const svg = div.querySelector("svg");
      if (!svg) {
        document.body.removeChild(div);
        resolve(null);
        return;
      }
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement("canvas");
      canvas.width = 700;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 700, 300);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
        root.unmount();
        document.body.removeChild(div);
      };
      img.onerror = () => {
        resolve(null);
        root.unmount();
        document.body.removeChild(div);
      };
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
    }, 600);
  });
}

function IMUPage() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(deviceListReducer, deviceListInitialState);
  const {
    list: imuList,
    loading,
    error,
    search,
    user,
    deleteId,
    deleting,
    deleteMsg,
    pdfLoading,
  } = state;

  const isAdmin = getRoleFromToken() === "Admin";

  const fetchIMU = useCallback(async () => {
    dispatch({ type: DEVICE_LIST_ACTIONS.FETCH_START });
    try {
      const res = await imuService.getAll();
      dispatch({ type: DEVICE_LIST_ACTIONS.FETCH_SUCCESS, payload: res.data });
    } catch {
      dispatch({
        type: DEVICE_LIST_ACTIONS.FETCH_ERROR,
        payload: "Failed to load IMU data. Please login again.",
      });
    }
  }, []);

  useEffect(() => {
    fetchIMU();
    profileService
      .getMe()
      .then((res) => dispatch({ type: DEVICE_LIST_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
  }, [fetchIMU]);

  const handleLogout = useCallback(() => {
    clearToken();
    navigate("/");
  }, [navigate]);

  const handleModuleClick = useCallback(
    (mod) => {
      const map = {
        ins: "/ins",
        dcdc: "/dcdc",
        imu: "/imu",
        calibration: "/calibration",
        vendor: "/vendor",
        demands: "/demands",
      };
      if (mod === "imu") return;
      if (mod === "approvals") {
        navigate("/admin", { state: { module: "approvals" } });
        return;
      }
      if (mod === "users") {
        navigate("/admin", { state: { module: "users" } });
        return;
      }
      navigate(map[mod] || (isAdmin ? "/admin" : "/dashboard"));
    },
    [navigate, isAdmin]
  );

  const handleDelete = useCallback(async () => {
    if (!deleteId) return;
    dispatch({ type: DEVICE_LIST_ACTIONS.DELETE_START });
    try {
      await imuService.delete(deleteId);
      dispatch({ type: DEVICE_LIST_ACTIONS.DELETE_SUCCESS });
      setTimeout(() => dispatch({ type: DEVICE_LIST_ACTIONS.CANCEL_DELETE }), 1500);
    } catch {
      dispatch({ type: DEVICE_LIST_ACTIONS.DELETE_ERROR });
    }
  }, [deleteId]);

  const handleDownloadPDF = useCallback(async (imu) => {
    dispatch({ type: DEVICE_LIST_ACTIONS.SET_PDF_LOADING, payload: imu._id });
    try {
      const res = await imuService.getById(imu._id);
      await generateGraphPDF(res.data);
    } catch {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      dispatch({ type: DEVICE_LIST_ACTIONS.SET_PDF_LOADING, payload: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateGraphPDF = async (imu) => {
    const sets = imu.sets || [];
    let graphSections = "";
    for (const set of sets) {
      const chartData = buildChartData(set.readings || []);
      // Table
      const tableHeaders = ["Test Point", ...IMU_LIST_COLS.map((c) => c.label)]
        .map(
          (h) =>
            `<th style="border:1px solid #ddd;padding:6px 10px;background:#1e3a5f;color:white;font-size:11px;white-space:nowrap">${h}</th>`
        )
        .join("");
      const tableRows = (set.readings || [])
        .map(
          (r) =>
            `<tr>${["testPoint", ...IMU_LIST_COLS.map((c) => c.key)].map((k) => `<td style="border:1px solid #ddd;padding:5px 10px;font-size:11px;text-align:center">${r[k] !== null && r[k] !== undefined ? r[k] : "\u2014"}</td>`).join("")}</tr>`
        )
        .join("");
      const tableHTML = `<div style="overflow-x:auto;margin-bottom:20px"><table style="border-collapse:collapse;width:100%;min-width:700px"><thead><tr>${tableHeaders}</tr></thead><tbody>${tableRows}</tbody></table></div>`;
      // Graphs
      let graphImgs = "";
      for (const gDef of IMU_GRAPH_DEFS) {
        const imgData = await captureGraphImage(chartData, gDef);
        if (imgData) {
          graphImgs += `<div style="margin-bottom:20px"><h4 style="color:#1e3a5f;margin-bottom:6px;font-size:13px">${gDef.title}</h4><img src="${imgData}" style="width:100%;max-width:680px;border:1px solid #e5e7eb;border-radius:6px"/></div>`;
        } else {
          graphImgs += `<p style="color:#888;font-size:12px;margin-bottom:12px">\ud83d\udcca ${gDef.title} \u2014 No data</p>`;
        }
      }
      graphSections += `<div style="margin-top:28px;page-break-inside:avoid"><h3 style="color:#1e3a5f;border-bottom:2px solid #1e3a5f;padding-bottom:4px">${set.setName}</h3><p style="font-size:12px;color:#555;margin-bottom:12px">${(set.readings || []).length} test point(s)</p>${tableHTML}${graphImgs}</div>`;
    }
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${imu.serialNumber} \u2014 IMU Report</title><style>body{font-family:Arial,sans-serif;margin:32px;color:#222}h1{color:#1e3a5f}h2{color:#1e3a5f}@media print{body{margin:16px}}</style></head><body><h1>IMU Report: ${imu.serialNumber}</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px;font-size:13px"><p><strong>Sensor Model:</strong> ${imu.sensorModel || "\u2014"}</p><p><strong>Manufacturer:</strong> ${imu.manufacturerName || "\u2014"}</p><p><strong>Part No.:</strong> ${imu.partNo || "\u2014"}</p><p><strong>Order No.:</strong> ${imu.orderNo || "\u2014"}</p><p><strong>Created:</strong> ${new Date(imu.createdAt).toLocaleDateString("en-IN")}</p></div><hr style="border-color:#1e3a5f;margin-bottom:8px"/>${graphSections}</body></html>`;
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
    }, 800);
  };

  // Capture a recharts graph as a PNG dataURL via hidden div
  const captureGraphImage = (chartData, graphDef) => {
    return new Promise((resolve) => {
      if (!chartData || chartData.length === 0) {
        resolve(null);
        return;
      }

      // Build an SVG representation using recharts in a hidden div
      const container = document.createElement("div");
      container.style.cssText =
        "position:fixed;top:-9999px;left:-9999px;width:680px;height:280px;background:white;z-index:-1";
      document.body.appendChild(container);

      // Use a temporary iframe to render recharts
      const iframe = document.createElement("iframe");
      iframe.style.cssText =
        "position:fixed;top:-9999px;left:-9999px;width:680px;height:300px;border:none";
      document.body.appendChild(iframe);

      // Simple inline chart as SVG via path calculations
      const allValues = graphDef.lines.flatMap((l) =>
        chartData.map((d) => d[l.dataKey]).filter((v) => v != null)
      );
      const minV = allValues.length ? Math.min(...allValues) : 0;
      const maxV = allValues.length ? Math.max(...allValues) : 1;
      const range = maxV - minV || 1;
      const W = 640,
        H = 200,
        padL = 50,
        padB = 30,
        padT = 30,
        padR = 20;
      const iW = W - padL - padR,
        iH = H - padT - padB;
      const n = chartData.length;

      const toX = (i) => padL + (n <= 1 ? iW / 2 : (i / (n - 1)) * iW);
      const toY = (v) => padT + iH - ((v - minV) / range) * iH;

      let paths = "";
      let legend = "";
      graphDef.lines.forEach((line, li) => {
        const pts = chartData
          .map((d, i) => (d[line.dataKey] != null ? `${toX(i)},${toY(d[line.dataKey])}` : null))
          .filter(Boolean);
        if (pts.length > 1) {
          paths += `<polyline points="${pts.join(" ")}" fill="none" stroke="${line.color}" stroke-width="2"/>`;
          pts.forEach((pt, pi) => {
            const [cx, cy] = pt.split(",");
            paths += `<circle cx="${cx}" cy="${cy}" r="3" fill="${line.color}"/>`;
          });
        }
        legend += `<rect x="${padL + li * 140}" y="${H - 14}" width="12" height="12" fill="${line.color}"/>
                   <text x="${padL + li * 140 + 16}" y="${H - 4}" font-size="10" fill="#555">${line.name}</text>`;
      });

      // Y-axis labels
      const yTicks = 4;
      let yLabels = "",
        yLines = "";
      for (let i = 0; i <= yTicks; i++) {
        const v = minV + (range * i) / yTicks;
        const y = toY(v);
        yLabels += `<text x="${padL - 6}" y="${y + 4}" font-size="10" text-anchor="end" fill="#666">${v.toFixed(2)}</text>`;
        yLines += `<line x1="${padL}" y1="${y}" x2="${padL + iW}" y2="${y}" stroke="#eee" stroke-width="1"/>`;
      }

      // X-axis labels
      let xLabels = "";
      const step = Math.max(1, Math.floor(n / 8));
      for (let i = 0; i < n; i += step) {
        const x = toX(i);
        xLabels += `<text x="${x}" y="${H - padB + 16}" font-size="10" text-anchor="middle" fill="#666">${chartData[i].testPoint ?? i}</text>`;
      }

      const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 20}" style="background:white">
        <rect width="${W}" height="${H + 20}" fill="white"/>
        ${yLines}
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + iH}" stroke="#ccc" stroke-width="1"/>
        <line x1="${padL}" y1="${padT + iH}" x2="${padL + iW}" y2="${padT + iH}" stroke="#ccc" stroke-width="1"/>
        ${paths}
        ${yLabels}
        ${xLabels}
        ${legend}
      </svg>`;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H + 20;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, W, H + 20);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL("image/png");
        document.body.removeChild(container);
        document.body.removeChild(iframe);
        resolve(dataUrl);
      };
      img.onerror = () => {
        document.body.removeChild(container);
        document.body.removeChild(iframe);
        resolve(null);
      };
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgContent)));
    });
  };

  const filteredList = imuList.filter(
    (i) =>
      i.serialNumber?.toLowerCase().includes(search.toLowerCase()) ||
      i.sensorModel?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0 md:ml-64">
          {/* HEADER */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-blue-900">IMU Details</h2>
              <p className="text-gray-500 text-sm mt-1">
                Manage all Inertial Measurement Unit modules
              </p>
            </div>
            <button
              onClick={() => navigate("/create-imu")}
              className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-2 text-sm"
            >
              <span>+</span> Create New IMU
            </button>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-blue-700 text-xl">📡</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Total IMU Units</p>
                <p className="text-3xl font-bold text-blue-900">{imuList.length}</p>
              </div>
            </div>
          </div>

          {/* SEARCH */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="🔍 Search IMU by serial number or model..."
              value={search}
              onChange={(e) =>
                dispatch({ type: DEVICE_LIST_ACTIONS.SET_SEARCH, payload: e.target.value })
              }
              className="w-full border p-3 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl mb-4">
              {error}
            </div>
          )}

          {loading && (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3 animate-spin">📡</div>
              <p>Loading IMU units...</p>
            </div>
          )}

          {/* TABLE */}
          {!loading && !error && (
            <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
              {filteredList.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-medium">No IMU units found</p>
                  <p className="text-sm mt-1">
                    {search ? "Try a different search" : "Create your first IMU unit"}
                  </p>
                </div>
              ) : (
                <table className="w-full text-sm min-w-[600px]">
                  <thead className="bg-blue-900 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">#</th>
                      <th className="px-4 py-3 text-left">Serial Number</th>
                      <th className="px-4 py-3 text-left hidden sm:table-cell">Sensor Model</th>
                      <th className="px-4 py-3 text-left hidden sm:table-cell">Manufacturer</th>
                      <th className="px-4 py-3 text-left hidden md:table-cell">Created At</th>
                      <th className="px-4 py-3 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredList.map((imu, index) => (
                      <tr key={imu._id} className="border-b hover:bg-blue-50 transition">
                        <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                        <td className="px-4 py-3 font-semibold text-blue-800">
                          {imu.serialNumber}
                        </td>
                        <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">
                          {imu.sensorModel || <span className="text-gray-300 italic">—</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">
                          {imu.manufacturerName || <span className="text-gray-300 italic">—</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                          {new Date(imu.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => navigate(`/imu/${imu._id}`)}
                              className="bg-blue-900 text-white px-3 py-1.5 rounded-lg hover:bg-blue-800 transition text-xs font-semibold"
                            >
                              View →
                            </button>
                            <button
                              onClick={() => handleDownloadPDF(imu)}
                              disabled={pdfLoading === imu._id}
                              className="bg-orange-500 text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 transition text-xs font-semibold disabled:opacity-50 flex items-center gap-1"
                            >
                              {pdfLoading === imu._id ? "⏳" : "📄"} PDF
                            </button>
                            <button
                              onClick={() =>
                                dispatch({
                                  type: DEVICE_LIST_ACTIONS.CONFIRM_DELETE,
                                  payload: imu._id,
                                })
                              }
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
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete IMU?</h3>
              <p className="text-gray-500 text-sm">
                This will permanently delete this IMU unit and all its test data. This action cannot
                be undone.
              </p>
            </div>
            {deleteMsg && (
              <div
                className={`text-sm p-3 rounded-lg mb-4 text-center font-medium
                ${deleteMsg.includes("OK") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
              >
                {deleteMsg}
              </div>
            )}
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => dispatch({ type: DEVICE_LIST_ACTIONS.CANCEL_DELETE })}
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

export default IMUPage;
