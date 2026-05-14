// ============================================================
// components/ProtectedRoute.js — ROUTE GUARD
// UPDATED: Supports requiredRole as string OR array of strings
// Examples:
//   <ProtectedRoute requiredRole="Admin">
//   <ProtectedRoute requiredRole={["Admin", "SuperAdmin"]}>
// ============================================================

import React from "react";
import { Navigate } from "react-router-dom";
import { getToken, decodeToken, isTokenExpired, clearToken } from "../utils/tokenUtils";

function ProtectedRoute({ children, requiredRole }) {
  const token = getToken();

  if (!token) return <Navigate to="/" replace />;

  const decoded = decodeToken(token);
  if (!decoded) {
    clearToken();
    return <Navigate to="/" replace />;
  }

  if (isTokenExpired()) {
    clearToken();
    return <Navigate to="/" replace />;
  }

  if (requiredRole) {
    // Accept both string and array
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!allowedRoles.includes(decoded.role)) {
      // Redirect to appropriate home based on actual role
      if (decoded.role === "SuperAdmin") return <Navigate to="/super-admin" replace />;
      if (decoded.role === "Admin") return <Navigate to="/admin" replace />;
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
}

export default ProtectedRoute;
