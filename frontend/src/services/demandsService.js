// ============================================================
// services/demandService.js — DEMAND API CALLS
// ============================================================

import api from "../api/api";

export const demandService = {
  create: (data) => api.post("/api/demands/create", data),
  getAll: () => api.get("/api/demands/all"),
  getById: (id) => api.get(`/api/demands/${id}`),
  markCompleted: (id) => api.put(`/api/demands/${id}/complete`),
  deleteById: (id) => api.delete(`/api/demands/${id}`),
};
