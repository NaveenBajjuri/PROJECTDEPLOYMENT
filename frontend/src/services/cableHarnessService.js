// ============================================================
// services/cableHarnessService.js — CABLE HARNESS API CALLS
// ============================================================

import api from "../api/api";

const BASE = "/api/cable-harness";

const cableHarnessService = {
  getAll: () => api.get(`${BASE}/all`),
  getById: (id) => api.get(`${BASE}/${id}`),
  create: (data) => api.post(`${BASE}/create`, data),
  delete: (id) => api.delete(`${BASE}/${id}`),
};

export default cableHarnessService;
