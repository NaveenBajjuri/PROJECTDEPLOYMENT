// ============================================================
// src/components/ProtectedRoute.js — FRONTEND ROUTE GUARD
// FIX: Without this, anyone could type /admin or /dashboard
//      directly in the browser and see the UI (even though
//      backend API calls would fail, the page itself loaded).
//
// HOW IT WORKS:
// 1. Checks if a token exists in localStorage
// 2. If no token → redirect to login page immediately
// 3. If requiredRole is set (e.g. "Admin") → decode the token
//    and check the role matches before allowing access
// 4. If role doesn't match → redirect to /dashboard (not login)
//
// USAGE in App.js:
//   <Route path="/dashboard" element={
//     <ProtectedRoute><Dashboard /></ProtectedRoute>
//   }/>
//   <Route path="/admin" element={
//     <ProtectedRoute requiredRole="Admin"><AdminDashboard /></ProtectedRoute>
//   }/>
// ============================================================

import React from "react";
import { Navigate } from "react-router-dom";

// Decode JWT payload without a library
// JWT format: header.payload.signature (all base64url encoded)
// We only need the payload (index 1) to read the role
function decodeToken(token) {
  try {
    const payload = token.split(".")[1];
    // atob decodes base64; replace fixes base64url → base64 padding
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

function ProtectedRoute({ children, requiredRole }) {
  const token = localStorage.getItem("token");

  // No token at all → send to login
  if (!token) {
    return <Navigate to="/" replace />;
  }

  const decoded = decodeToken(token);

  // Token is malformed or couldn't be decoded → send to login
  if (!decoded) {
    localStorage.removeItem("token");
    return <Navigate to="/" replace />;
  }

  // Token is expired (exp is Unix timestamp in seconds)
  if (decoded.exp && decoded.exp * 1000 < Date.now()) {
    localStorage.removeItem("token");
    return <Navigate to="/" replace />;
  }

  // Role check: if a specific role is required and doesn't match
  // → send to /dashboard (they're logged in, just wrong role)
  if (requiredRole && decoded.role !== requiredRole) {
    return <Navigate to="/dashboard" replace />;
  }

  // All checks passed — render the protected page
  return children;
}

export default ProtectedRoute;
