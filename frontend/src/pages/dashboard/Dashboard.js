// ============================================================
// src/pages/dashboard/Dashboard.js — USER DASHBOARD
// REFACTORED: useReducer replaces useState
// ============================================================
import React, { useReducer, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { profileService } from "../../services/profileService";
import {
  dashboardReducer,
  dashboardInitialState,
  DASHBOARD_ACTIONS,
} from "../../reducers/dashboardReducer";
import { clearToken } from "../../utils/tokenUtils";

function Dashboard() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(dashboardReducer, dashboardInitialState);
  const { activeModule, user } = state;

  useEffect(() => {
    profileService
      .getMe()
      .then((res) => dispatch({ type: DASHBOARD_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    clearToken();
    navigate("/");
  };

  const handleModuleClick = (module) => {
    if (module === "ins") {
      navigate("/ins");
      return;
    }
    if (module === "dcdc") {
      navigate("/dcdc");
      return;
    }
    if (module === "imu") {
      navigate("/imu");
      return;
    }
    if (module === "calibration") {
      navigate("/calibration");
      return;
    }
    if (module === "vendor") {
      navigate("/vendor");
      return;
    }
    if (module === "demands") {
      navigate("/demands");
      return;
    }
    dispatch({ type: DASHBOARD_ACTIONS.SET_ACTIVE_MODULE, payload: module });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        <Sidebar activeModule={activeModule} onModuleClick={handleModuleClick} isAdmin={false} />
        <div
          className="flex-1 bg-gray-100 p-4 md:p-10 overflow-y-auto md:ml-64"
          style={{ minHeight: "calc(100vh - 48px)" }}
        >
          {activeModule === "home" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white shadow-2xl rounded-2xl px-6 py-10 sm:px-16 sm:py-14 text-center max-w-3xl w-full">
                <div className="w-16 h-16 bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-6">
                  <span className="text-white text-2xl font-black">RCI</span>
                </div>
                <h2 className="text-4xl font-bold text-blue-900 mb-3">Welcome to RCI</h2>
                <p className="text-gray-500 mb-2">Inertial Navigation System Portal</p>
                <div className="border-t pt-6 mt-6">
                  <p className="text-sm text-gray-400 mb-3">Internship Project by</p>
                  <div className="flex justify-center gap-4 sm:gap-8 text-sm sm:text-base font-semibold text-gray-700 flex-wrap">
                    <span>Maruvada Srilakshmi</span>
                    <span>Anumula Sameeksha</span>
                    <span>Bajjuri Naveen</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          {activeModule === "vendor" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
                <div className="text-5xl mb-4">🏭</div>
                <h3 className="text-2xl font-bold text-gray-700 mb-2">Vendor Module</h3>
                <p className="text-gray-500">Vendor management is under development</p>
              </div>
            </div>
          )}
          {activeModule === "demands" && (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md w-full">
                <div className="text-5xl mb-4">📋</div>
                <h3 className="text-2xl font-bold text-gray-700 mb-2">Demands Module</h3>
                <p className="text-gray-500">Demands tracking is under development</p>
              </div>
            </div>
          )}
          {activeModule !== "home" &&
            activeModule !== "ins" &&
            activeModule !== "vendor" &&
            activeModule !== "demands" && (
              <div className="flex items-center justify-center h-full">
                <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                  <div className="text-5xl mb-4">🚧</div>
                  <h3 className="text-2xl font-bold text-gray-700 mb-2">
                    {activeModule.toUpperCase()} Module
                  </h3>
                  <p className="text-gray-500">This module is under development</p>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
