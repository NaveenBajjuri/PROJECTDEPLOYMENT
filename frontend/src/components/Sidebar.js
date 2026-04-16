// ============================================================
// src/components/Sidebar.js — REUSABLE SIDEBAR (unchanged)
// ============================================================
import React from "react";

const MODULES = [
  { key: "ins",          label: "INS",          icon: "🛰️" },
  { key: "dcdc",         label: "DC-DC",         icon: "⚡" },
  { key: "imu",          label: "IMU",           icon: "📡" },
  { key: "compass",      label: "Compass",       icon: "🧭" },
  { key: "cableHarness", label: "Cable Harness", icon: "🔌" }
];

function Sidebar({ activeModule, onModuleClick, isAdmin }) {
  return (
    <div className="w-64 bg-gray-900 text-white flex flex-col min-h-screen">
      <div className="px-6 py-5 border-b border-gray-700">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Modules</h2>
      </div>
      <ul className="flex-1 px-4 py-4 space-y-1">
        {MODULES.map((mod) => (
          <li
            key={mod.key}
            onClick={() => onModuleClick(mod.key)}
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
          <li
            onClick={() => onModuleClick("approvals")}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 text-sm font-medium
              ${activeModule === "approvals"
                ? "bg-yellow-600 text-white shadow-md"
                : "text-gray-300 hover:bg-gray-800 hover:text-yellow-400"}`}
          >
            <span>✅</span>
            <span>Approvals</span>
          </li>
        )}
      </ul>
    </div>
  );
}

export default Sidebar;
