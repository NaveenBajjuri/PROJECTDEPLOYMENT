// ============================================================
// src/pages/cableHarness/CableHarnessDetail.js — DETAIL PAGE
// ============================================================

import React, { useEffect, useReducer, useCallback } from "react";
import {
  deviceDetailReducer,
  deviceDetailInitialState,
  DETAIL_ACTIONS,
} from "../../reducers/deviceDetailReducer";
import { useParams, useNavigate } from "react-router-dom";
import cableHarnessService from "../../services/cableHarnessService";
import { profileService } from "../../services/profileService";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { clearToken, getRoleFromToken } from "../../utils/tokenUtils";

function CableHarnessDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(deviceDetailReducer, deviceDetailInitialState);
  const {
    device: ch,
    loading,
    showDeleteModal: showDelete,
    deleting,
    user,
  } = state;
  const error = null;

  const isAdmin = getRoleFromToken() === "Admin";

  const fetchCH = useCallback(async () => {
    dispatch({ type: DETAIL_ACTIONS.SET_LOADING, payload: true });
    try {
      const res = await cableHarnessService.getById(id);
      dispatch({ type: DETAIL_ACTIONS.SET_DEVICE, payload: res.data });
    } catch {
      dispatch({ type: DETAIL_ACTIONS.SET_LOADING, payload: false });
    }
  }, [id]);

  useEffect(() => {
    fetchCH();
    profileService
      .getMe()
      .then((res) => dispatch({ type: DETAIL_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
  }, [fetchCH]);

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
        cableHarness: "/cable-harness",
        calibration: "/calibration",
        vendor: "/vendor",
        demands: "/demands",
      };
      if (mod === "cableHarness") {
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
      navigate(map[mod] || (isAdmin ? "/admin" : "/dashboard"));
    },
    [navigate, isAdmin]
  );

  const handleDelete = async () => {
    dispatch({ type: DETAIL_ACTIONS.DELETE_START });
    try {
      await cableHarnessService.delete(id);
      navigate("/cable-harness");
    } catch {
      dispatch({ type: DETAIL_ACTIONS.DELETE_ERROR });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-spin">⚙️</div>
          <p className="text-gray-500">Loading Cable Harness data...</p>
        </div>
      </div>
    );
  }

  if (error || !ch) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 text-lg">{error || "Not found"}</p>
          <button
            onClick={() => navigate("/cable-harness")}
            className="mt-4 bg-blue-900 text-white px-6 py-2 rounded-lg"
          >
            Back to List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule="cableHarness" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-x-auto min-w-0 md:ml-64">
          {/* BACK + HEADER */}
          <button
            onClick={() => navigate("/cable-harness")}
            className="text-blue-900 text-sm mb-4 hover:underline flex items-center gap-1"
          >
            ← Back to Cable Harness List
          </button>

          <div className="bg-white rounded-2xl shadow p-5 mb-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-3xl">🔌</span>
                  <h1 className="text-2xl font-bold text-blue-900">{ch.serialNumber}</h1>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-1 text-sm text-gray-600">
                  <p>
                    <span className="font-semibold">Model:</span>{" "}
                    {ch.harnessModel || <em className="text-gray-400">—</em>}
                  </p>
                  <p>
                    <span className="font-semibold">Connector:</span>{" "}
                    {ch.connectorType || <em className="text-gray-400">—</em>}
                  </p>
                  <p>
                    <span className="font-semibold">Cable Length:</span>{" "}
                    {ch.cableLength != null ? `${ch.cableLength} m` : <em className="text-gray-400">—</em>}
                  </p>
                  <p>
                    <span className="font-semibold">Part No.:</span>{" "}
                    {ch.partNo || <em className="text-gray-400">—</em>}
                  </p>
                  <p>
                    <span className="font-semibold">Order No.:</span>{" "}
                    {ch.orderNo || <em className="text-gray-400">—</em>}
                  </p>
                  <p>
                    <span className="font-semibold">Manufacturer:</span>{" "}
                    {ch.manufacturerName || <em className="text-gray-400">—</em>}
                  </p>
                </div>
              </div>
              <button
                onClick={() => dispatch({ type: DETAIL_ACTIONS.CONFIRM_DELETE })}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition text-sm font-semibold flex items-center gap-2"
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* DELETE MODAL */}
      {showDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">🗑️</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Delete Cable Harness?</h3>
              <p className="text-gray-500 text-sm">
                Permanently delete <strong>{ch.serialNumber}</strong> and all test data.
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

export default CableHarnessDetail;
