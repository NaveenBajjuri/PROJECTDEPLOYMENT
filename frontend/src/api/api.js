// ============================================================
// api/api.js — CENTRALIZED AXIOS INSTANCE
// Attaches JWT and handles 401 auto-logout
// ============================================================

import axios from "axios";
import { API_BASE_URL } from "../constants";
import { getToken, clearToken } from "../utils/tokenUtils";

const api = axios.create({ baseURL: API_BASE_URL });

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401 → clear token and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearToken();
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

export default api;
