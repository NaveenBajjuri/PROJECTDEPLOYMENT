// ============================================================
// src/pages/IMUPage.js — IMU LIST PAGE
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
        cableHarness: "/cable-harness",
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
