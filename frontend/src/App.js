// ============================================================
// src/App.js
// UPDATED: Added /profile route, wrapped with ProtectedRoute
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
import Profile        from "./pages/Profile";
import ProtectedRoute from "./components/ProtectedRoute";

function Layout() {
  const location = useLocation();

  const hideHeaderFooter =
    location.pathname.startsWith("/dashboard") ||
    location.pathname.startsWith("/admin")     ||
    location.pathname.startsWith("/ins")       ||
    location.pathname.startsWith("/create-ins")||
    location.pathname.startsWith("/profile");

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">

      {!hideHeaderFooter && (
        <header className="bg-blue-900 text-white py-6 shadow-md">
          <div className="max-w-6xl mx-auto text-center">
            <h1 className="text-3xl font-bold">DRDO - RCI</h1>
            <p className="text-lg">Inertial Navigation System Portal</p>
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
          <Route path="/create-ins" element={<ProtectedRoute><CreateINS /></ProtectedRoute>}/>
          <Route path="/profile"   element={<ProtectedRoute><Profile /></ProtectedRoute>}/>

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
