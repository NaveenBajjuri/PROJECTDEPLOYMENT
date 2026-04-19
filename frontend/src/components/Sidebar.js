// ============================================================
// src/components/Sidebar.js — RESPONSIVE SIDEBAR
// Features: collapsible on both mobile and desktop
// ============================================================
import React, { useState, useEffect } from "react";

const MODULES = [
  { key: "ins",          label: "INS",          icon: "🛰️" },
  { key: "dcdc",         label: "DC-DC",         icon: "⚡" },
  { key: "imu",          label: "IMU",           icon: "📡" },
  { key: "calibration",  label: "Calibration",   icon: "🔬" },
  { key: "compass",      label: "Compass",       icon: "🧭" },
  { key: "cableHarness", label: "Cable Harness", icon: "🔌" }
];

function Sidebar({ activeModule, onModuleClick, isAdmin, sidebarOpen, setSidebarOpen }) {
  const [localOpen, setLocalOpen] = useState(true);

  const isOpen = sidebarOpen !== undefined ? sidebarOpen : localOpen;
  const setIsOpen = setSidebarOpen !== undefined ? setSidebarOpen : setLocalOpen;

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setIsOpen(false);
    };
    if (window.innerWidth < 768) setIsOpen(false);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModuleClick = (key) => {
    onModuleClick(key);
    if (window.innerWidth < 768) setIsOpen(false);
  };

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="md:hidden fixed top-16 left-3 z-50 bg-blue-900 text-white p-2 rounded-lg shadow-lg"
        aria-label="Toggle sidebar"
      >
        {isOpen ? "✕" : "☰"}
      </button>

      {/* Desktop toggle button — shown when sidebar is collapsed */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="hidden md:flex fixed top-20 left-3 z-50 bg-blue-900 text-white p-2 rounded-lg shadow-lg items-center justify-center"
          aria-label="Open sidebar"
          title="Open sidebar"
        >
          ☰
        </button>
      )}

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-40 z-30"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          bg-gray-900 text-white flex flex-col
          fixed md:relative top-0 left-0 h-full z-40
          transition-all duration-300 ease-in-out
          ${isOpen ? "w-64 translate-x-0" : "w-0 -translate-x-full md:-translate-x-0 overflow-hidden"}
          self-stretch
        `}
        style={{ minHeight: "100vh" }}
      >
        <div className="px-6 py-5 border-b border-gray-700 flex items-center justify-between" style={{minWidth:"256px"}}>
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Modules</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-gray-400 hover:text-white text-lg transition"
            title="Close sidebar"
          >
            ✕
          </button>
        </div>
        <ul className="flex-1 px-4 py-4 space-y-1 overflow-y-auto" style={{minWidth:"256px"}}>
          {MODULES.map((mod) => (
            <li
              key={mod.key}
              onClick={() => handleModuleClick(mod.key)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium
                ${activeModule === mod.key
                  ? "bg-blue-700 text-white shadow-md"
                  : "text-gray-300 hover:bg-gray-800 hover:text-yellow-400"}`}
            >
              <span>{mod.icon}</span>
              <span>{mod.label}</span>
            </li>
          ))}
          {isAdmin && (
            <>
              <li
                onClick={() => handleModuleClick("approvals")}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium
                  ${activeModule === "approvals"
                    ? "bg-yellow-600 text-white shadow-md"
                    : "text-gray-300 hover:bg-gray-800 hover:text-yellow-400"}`}
              >
                <span>✅</span>
                <span>Approvals</span>
              </li>
              <li
                onClick={() => handleModuleClick("users")}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium
                  ${activeModule === "users"
                    ? "bg-purple-600 text-white shadow-md"
                    : "text-gray-300 hover:bg-gray-800 hover:text-yellow-400"}`}
              >
                <span>👥</span>
                <span>Users</span>
              </li>
            </>
          )}
        </ul>
        <div className="px-4 py-3 border-t border-gray-700 text-xs text-gray-500 text-center" style={{minWidth:"256px"}}>
          RCI INS Portal
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
