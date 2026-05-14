// ============================================================
// App.js — APPLICATION ROUTER
// Context providers wrapping ensures auth + notifications are
// available to every component without prop drilling.
// ============================================================

import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import AppLayout from "./layouts/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";

// Auth Pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

// Dashboard Pages
import Dashboard from "./pages/dashboard/Dashboard";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import SuperAdminDashboard from "./pages/dashboard/SuperAdminDashboard";

// INS Pages
import INSPage from "./pages/ins/INSPage";
import INSDetail from "./pages/ins/INSDetail";
import CreateINS from "./pages/ins/CreateINS";

// DC-DC Pages
import DCDCPage from "./pages/dcdc/DCDCPage";
import DCDCDetail from "./pages/dcdc/DCDCDetail";
import CreateDCDC from "./pages/dcdc/CreateDCDC";

// Cable Harness Pages
import CableHarnessPage from "./pages/cableHarness/CableHarnessPage";
import CableHarnessDetail from "./pages/cableHarness/CableHarnessDetail";
import CreateCableHarness from "./pages/cableHarness/CreateCableHarness";

// IMU Pages
import IMUPage from "./pages/imu/IMUPage";
import IMUDetail from "./pages/imu/IMUDetail";
import CreateIMU from "./pages/imu/CreateIMU";

// Other Pages
import CalibrationPage from "./pages/calibration/CalibrationPage";
import VendorPage from "./pages/vendor/VendorPage";
import VendorDetail from "./pages/vendor/VendorDetail";
import DemandsPage from "./pages/demands/DemandsPage";
import Profile from "./pages/profile/Profile";

function App() {
  return (
    <Router>
      {/* AuthProvider inside Router so hooks can useNavigate */}
      <AuthProvider>
        <NotificationProvider>
          <AppLayout>
            <Routes>
              {/* ── Public ───────────────────────────────── */}
              <Route path="/" element={<Login />} />
              <Route path="/signup" element={<Register />} />

              {/* ── Dashboard ────────────────────────────── */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              {/* ── Admin ────────────────────────────────── */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="Admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* ── Super Admin ───────────────────────────── */}
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute requiredRole="SuperAdmin">
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* ── INS ──────────────────────────────────── */}
              <Route
                path="/ins"
                element={
                  <ProtectedRoute>
                    <INSPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ins/:id"
                element={
                  <ProtectedRoute>
                    <INSDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-ins"
                element={
                  <ProtectedRoute>
                    <CreateINS />
                  </ProtectedRoute>
                }
              />

              {/* ── DC-DC ────────────────────────────────── */}
              <Route
                path="/dcdc"
                element={
                  <ProtectedRoute>
                    <DCDCPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dcdc/:id"
                element={
                  <ProtectedRoute>
                    <DCDCDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-dcdc"
                element={
                  <ProtectedRoute>
                    <CreateDCDC />
                  </ProtectedRoute>
                }
              />

              {/* ── IMU ──────────────────────────────────── */}
              <Route
                path="/imu"
                element={
                  <ProtectedRoute>
                    <IMUPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/imu/:id"
                element={
                  <ProtectedRoute>
                    <IMUDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-imu"
                element={
                  <ProtectedRoute>
                    <CreateIMU />
                  </ProtectedRoute>
                }
              />

              {/* ── Cable Harness ─────────────────────────── */}
              <Route
                path="/cable-harness"
                element={
                  <ProtectedRoute>
                    <CableHarnessPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cable-harness/:id"
                element={
                  <ProtectedRoute>
                    <CableHarnessDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-cable-harness"
                element={
                  <ProtectedRoute>
                    <CreateCableHarness />
                  </ProtectedRoute>
                }
              />

              {/* ── Other ────────────────────────────────── */}
              <Route
                path="/calibration"
                element={
                  <ProtectedRoute>
                    <CalibrationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor"
                element={
                  <ProtectedRoute>
                    <VendorPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor/:id"
                element={
                  <ProtectedRoute>
                    <VendorDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/demands"
                element={
                  <ProtectedRoute>
                    <DemandsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </AppLayout>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
