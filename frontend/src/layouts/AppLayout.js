// ============================================================
// layouts/AppLayout.js — ROOT LAYOUT WRAPPER
// Shows/hides header and footer based on current route
// ============================================================

import React from "react";
import { useLocation } from "react-router-dom";

const ROUTES_WITHOUT_CHROME = [
  "/dashboard",
  "/admin",
  "/super-admin",
  "/ins",
  "/create-ins",
  "/dcdc",
  "/create-dcdc",
  "/imu",
  "/create-imu",
  "/calibration",
  "/vendor",
  "/demands",
  "/profile",
  "/cable-harness",
  "/create-cable-harness",
];

function AppLayout({ children }) {
  const location = useLocation();

  const hideChrome = ROUTES_WITHOUT_CHROME.some((r) => location.pathname.startsWith(r));

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      {!hideChrome && (
        <header className="bg-blue-900 text-white py-4 sm:py-6 shadow-md">
          <div className="max-w-6xl mx-auto text-center px-4">
            <h1 className="text-2xl sm:text-3xl font-bold">DRDO - RCI</h1>
            <p className="text-sm sm:text-lg">Inertial Navigation System Portal</p>
          </div>
        </header>
      )}

      <main className="flex-grow">{children}</main>

      {!hideChrome && (
        <footer className="bg-gray-800 text-white text-center py-4 text-sm">
          © 2026 DRDO - RCI
        </footer>
      )}
    </div>
  );
}

export default AppLayout;
