// ============================================================
// src/api/api.js — CENTRALIZED API CONFIGURATION
// FIXED: Added response interceptor to handle expired JWT tokens.
//        When backend returns 401 (token expired/invalid), the
//        user is automatically logged out and sent to login page.
// ============================================================

import axios from "axios";

const BASE_URL = process.env.REACT_APP_API_URL || "http://45.196.196.181:5000";

const api = axios.create({
  baseURL: BASE_URL
});

// ── REQUEST INTERCEPTOR ──────────────────────────────────────
// Automatically attaches the JWT token to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── RESPONSE INTERCEPTOR ─────────────────────────────────────
// FIX: Without this, when the 8-hour JWT expires the user stays
// on the dashboard and sees silent failures with no explanation.
// Now: any 401 response clears the token and redirects to login.
api.interceptors.response.use(
  (response) => response, // Pass through successful responses unchanged
  (error) => {
    if (error.response?.status === 401) {
      // Token is expired or invalid — clean up and force re-login
      localStorage.removeItem("token");
      // Use window.location so it works outside React component tree
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

export default api;
