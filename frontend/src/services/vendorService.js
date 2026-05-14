// ============================================================
// services/vendorService.js — VENDOR API CALLS
// ============================================================

import api from "../api/api";

export const vendorService = {
  create: (data) => api.post("/api/vendor/create", data),
  getAll: () => api.get("/api/vendor/all"),
  getById: (id) => api.get(`/api/vendor/${id}`),
  deleteById: (id) => api.delete(`/api/vendor/${id}`),
};
