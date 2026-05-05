// ============================================================
// src/App.js
// UPDATED: Added /dcdc and /dcdc/:id routes for DC-DC module
// ============================================================

import React from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";

import Login          from "./pages/Login";
import Register       from "./pages/Register";
import Dashboard      from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import INSPage        from "./pages/INSPage";
import INSDetail      from "./pages/INSDetail";
import CreateINS      from "./pages/CreateINS";
import DCDCPage       from "./pages/DCDCPage";
import DCDCDetail     from "./pages/DCDCDetail";
import CreateDCDC     from "./pages/CreateDCDC";
import IMUPage        from "./pages/IMUPage";
import IMUDetail      from "./pages/IMUDetail";
import CreateIMU      from "./pages/CreateIMU";
import CalibrationPage from "./pages/CalibrationPage";
import VendorPage     from "./pages/VendorPage";
import VendorDetail   from "./pages/VendorDetail";
import DemandsPage    from "./pages/DemandsPage";
import Profile        from "./pages/Profile";
import ProtectedRoute from "./components/ProtectedRoute";

function Layout() {
  const location = useLocation();

  const hideHeaderFooter =
    location.pathname.startsWith("/dashboard") ||
    location.pathname.startsWith("/admin")     ||
    location.pathname.startsWith("/ins")       ||
    location.pathname.startsWith("/create-ins")||
    location.pathname.startsWith("/dcdc")      ||
    location.pathname.startsWith("/create-dcdc")||
    location.pathname.startsWith("/imu")       ||
    location.pathname.startsWith("/create-imu")||
    location.pathname.startsWith("/calibration")||
    location.pathname.startsWith("/vendor")     ||
    location.pathname.startsWith("/demands")    ||
    location.pathname.startsWith("/profile");

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">

      {!hideHeaderFooter && (
        <header className="bg-blue-900 text-white py-4 sm:py-6 shadow-md">
          <div className="max-w-6xl mx-auto text-center px-4">
            <h1 className="text-2xl sm:text-3xl font-bold">DRDO - RCI</h1>
            <p className="text-sm sm:text-lg">Inertial Navigation System Portal</p>
          </div>
        </header>
      )}

      <main className="flex-grow">
        <Routes>
          <Route path="/"       element={<Login />} />
          <Route path="/signup" element={<Register />} />

          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}/>
          <Route path="/ins"       element={<ProtectedRoute><INSPage /></ProtectedRoute>}/>
          <Route path="/ins/:id"   element={<ProtectedRoute><INSDetail /></ProtectedRoute>}/>
          <Route path="/create-ins"  element={<ProtectedRoute><CreateINS /></ProtectedRoute>}/>

          {/* DC-DC ROUTES */}
          <Route path="/dcdc"        element={<ProtectedRoute><DCDCPage /></ProtectedRoute>}/>
          <Route path="/dcdc/:id"    element={<ProtectedRoute><DCDCDetail /></ProtectedRoute>}/>
          <Route path="/create-dcdc" element={<ProtectedRoute><CreateDCDC /></ProtectedRoute>}/>

          {/* IMU ROUTES */}
          <Route path="/imu"         element={<ProtectedRoute><IMUPage /></ProtectedRoute>}/>
          <Route path="/imu/:id"     element={<ProtectedRoute><IMUDetail /></ProtectedRoute>}/>
          <Route path="/create-imu"  element={<ProtectedRoute><CreateIMU /></ProtectedRoute>}/>

          {/* CALIBRATION ROUTE */}
          <Route path="/calibration" element={<ProtectedRoute><CalibrationPage /></ProtectedRoute>}/>

          {/* VENDOR ROUTES */}
          <Route path="/vendor"     element={<ProtectedRoute><VendorPage /></ProtectedRoute>}/>
          <Route path="/vendor/:id" element={<ProtectedRoute><VendorDetail /></ProtectedRoute>}/>

          {/* DEMANDS ROUTE */}
          <Route path="/demands"    element={<ProtectedRoute><DemandsPage /></ProtectedRoute>}/>

          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>}/>

          <Route path="/admin" element={
            <ProtectedRoute requiredRole="Admin">
              <AdminDashboard />
            </ProtectedRoute>
          }/>
        </Routes>
      </main>

      {!hideHeaderFooter && (
        <footer className="bg-gray-800 text-white text-center py-4 text-sm">
          © 2026 DRDO - RCI
        </footer>
      )}

    </div>
  );
}

function App() {
  return (
    <Router>
      <Layout />
    </Router>
  );
}

export default App;
