// ============================================================
// src/components/Sidebar.js — STATIC SIDEBAR (always visible on desktop)
// Features: always open on desktop, collapsible on mobile only
//           Calibration is a sub-module of INS
//           Vendor and Demands added as top-level modules
// ============================================================
import React, { useState, useEffect } from "react";

function Sidebar({ activeModule, onModuleClick, isAdmin }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [insExpanded, setInsExpanded] = useState(false);

  // Auto-expand INS if calibration is the active module
  useEffect(() => {
    if (activeModule === "ins" || activeModule === "calibration") {
      setInsExpanded(true);
    }
  }, [activeModule]);

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleModuleClick = (key) => {
    onModuleClick(key);
    setMobileOpen(false); // close on mobile after click
  };

  const isInsActive = activeModule === "ins" || activeModule === "calibration";

  const menuItem = (key, icon, label, activeColor = "bg-blue-700") => (
    <li
      key={key}
      onClick={() => handleModuleClick(key)}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium
        ${
          activeModule === key
            ? `${activeColor} text-white shadow-md`
            : "text-gray-300 hover:bg-gray-800 hover:text-yellow-400"
        }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </li>
  );

  return (
    <>
      {/* Mobile hamburger button — only shown on small screens */}
      <button
        onClick={() => setMobileOpen((prev) => !prev)}
        className="md:hidden fixed top-16 left-3 z-50 bg-blue-900 text-white p-2 rounded-lg shadow-lg"
        aria-label="Toggle sidebar"
      >
        {mobileOpen ? "✕" : "☰"}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-40 z-30"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — fixed on desktop (does NOT scroll with content), slide-in on mobile */}
      <aside
        className={`
          bg-gray-900 text-white flex flex-col flex-shrink-0
          fixed top-0 left-0 z-40 w-64
          transition-transform duration-300 ease-in-out
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
        style={{ height: "100vh", overflowY: "auto", top: 0 }}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Modules</h2>
          {/* Close button only on mobile */}
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden text-gray-400 hover:text-white text-lg transition"
            title="Close sidebar"
          >
            ✕
          </button>
        </div>

        <ul className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {/* INS — with collapsible Calibration sub-item */}
          <li>
            <div
              onClick={() => {
                setInsExpanded((prev) => !prev);
                handleModuleClick("ins");
              }}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium
                ${
                  isInsActive
                    ? "bg-blue-700 text-white shadow-md"
                    : "text-gray-300 hover:bg-gray-800 hover:text-yellow-400"
                }`}
            >
              <span>🛰️</span>
              <span className="flex-1">INS</span>
              <span
                className="text-xs text-gray-400 transition-transform duration-200"
                style={{ transform: insExpanded ? "rotate(180deg)" : "rotate(0deg)" }}
              >
                ▼
              </span>
            </div>

            {insExpanded && (
              <ul className="mt-1 ml-4 space-y-1">
                <li
                  onClick={() => handleModuleClick("calibration")}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium border-l-2 border-blue-500
                    ${
                      activeModule === "calibration"
                        ? "bg-blue-600 text-white shadow-md"
                        : "text-gray-400 hover:bg-gray-800 hover:text-yellow-400"
                    }`}
                >
                  <span>🔬</span>
                  <span>Calibration</span>
                </li>
              </ul>
            )}
          </li>

          {menuItem("dcdc", "⚡", "DC-DC")}
          {menuItem("imu", "📡", "IMU")}
          {menuItem("cableHarness", "🔌", "Cable Harness")}
          {menuItem("vendor", "🏭", "Vendor")}
          {menuItem("demands", "📋", "Demands")}

          {/* Admin-only items */}
          {isAdmin && (
            <>
              {menuItem("approvals", "✅", "Approvals", "bg-yellow-600")}
              {menuItem("users", "👥", "Users", "bg-purple-600")}
            </>
          )}
        </ul>

        <div className="px-4 py-3 border-t border-gray-700 text-xs text-gray-500 text-center">
          RCI INS Portal
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
