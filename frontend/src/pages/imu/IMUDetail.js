// ============================================================
// src/pages/IMUDetail.js — IMU DETAIL PAGE
// ============================================================

import React, { useEffect, useReducer, useCallback, useRef } from "react";
import {
  deviceDetailReducer,
  deviceDetailInitialState,
  DETAIL_ACTIONS,
} from "../../reducers/deviceDetailReducer";
import { useParams, useNavigate } from "react-router-dom";
import imuService from "../../services/imuService";
import { profileService } from "../../services/profileService";
import api from "../../api/api";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { clearToken, getRoleFromToken } from "../../utils/tokenUtils";

// --- MAIN COMPONENT -------------------------------------------
function IMUDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(deviceDetailReducer, deviceDetailInitialState);
  const {
    device: imu,
    loading,
    saving,
    msg,
    user,
    showDeleteModal,
    deleting,
  } = state;

  const isAdmin = getRoleFromToken() === "Admin";

  const fetchIMU = useCallback(async () => {
    dispatch({ type: DETAIL_ACTIONS.SET_LOADING, payload: true });
    try {
      const res = await imuService.getById(id);
      dispatch({ type: DETAIL_ACTIONS.SET_DEVICE, payload: res.data });
      if (res.data.sets && res.data.sets.length > 0) {
        dispatch({
          type: DETAIL_ACTIONS.SET_EDIT_READINGS,
          payload: res.data.sets[0].readings || [],
        });
      }
    } catch (err) {
      dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "X Failed to load IMU data." });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.SET_LOADING, payload: false });
    }
  }, [id]);

  useEffect(() => {
    fetchIMU();
    profileService
      .getMe()
      .then((res) => dispatch({ type: DETAIL_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
  }, [fetchIMU]);

  const handleLogout = () => {
    clearToken();
    navigate("/");
  };

  const handleModuleClick = (mod) => {
    if (mod === "imu") {
      navigate("/imu");
      return;
    }
    if (mod === "ins") {
      navigate("/ins");
      return;
    }
    if (mod === "dcdc") {
      navigate("/dcdc");
      return;
    }
    if (mod === "calibration") {
      navigate("/calibration");
      return;
    }
    if (mod==="cableHarness") {
      navigate("/cable-harness");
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

  // -- DELETE IMU --------------------------------------------
  const handleDeleteIMU = async () => {
    dispatch({ type: DETAIL_ACTIONS.DELETE_START });
    try {
      await imuService.delete(id);
      navigate("/imu");
    } catch (err) {
      dispatch({ type: DETAIL_ACTIONS.SET_MSG, payload: "X Failed to delete IMU." });
      dispatch({ type: DETAIL_ACTIONS.CANCEL_DELETE });
    } finally {
      dispatch({ type: DETAIL_ACTIONS.DELETE_ERROR });
    }
  };

  // --- LOADING ----------------------------------------------
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar onLogout={handleLogout} user={user} />
        <div className="flex flex-1">
          <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
          <div className="flex-1 flex items-center justify-center bg-gray-100 md:ml-64">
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
          <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
          <div className="flex-1 flex items-center justify-center bg-gray-100 md:ml-64">
            <div className="text-center">
              <p className="text-red-500 text-lg font-semibold">IMU unit not found.</p>
              <button
                onClick={() => navigate("/imu")}
                className="mt-4 bg-blue-900 text-white px-5 py-2 rounded-lg text-sm"
              >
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
        <Sidebar activeModule="imu" onModuleClick={handleModuleClick} isAdmin={isAdmin} />

        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0 md:ml-64">
          {/* BACK + HEADER */}
          <button
            onClick={() => navigate("/imu")}
            className="text-blue-900 text-sm mb-4 hover:underline flex items-center gap-1"
          >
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
                onClick={() => dispatch({ type: DETAIL_ACTIONS.CONFIRM_DELETE })}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition text-sm font-semibold flex items-center gap-2"
              >
                🗑️ Delete
              </button>
            </div>
          </div>

          {/* INFO CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                Sensor Model
              </p>
              <p className="font-bold text-gray-800">{imu.sensorModel || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                Manufacturer
              </p>
              <p className="font-bold text-gray-800">{imu.manufacturerName || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                Part No.
              </p>
              <p className="font-bold text-gray-800">{imu.partNo || "—"}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                Order No.
              </p>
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
              <div className="text-5xl mb-3">!️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete this IMU?</h3>
              <p className="text-gray-500 text-sm">
                <strong>{imu.serialNumber}</strong> and all its test sets will be permanently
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
                onClick={handleDeleteIMU}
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

export default IMUDetail;
