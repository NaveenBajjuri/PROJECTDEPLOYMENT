// ============================================================
// services/dcdcService.js — DC-DC API CALLS
// ============================================================

import api from "../api/api";

const BASE = "/api/dcdc";

const dcdcService = {
  getAll: () => api.get(`${BASE}/all`),
  getById: (id) => api.get(`${BASE}/${id}`),
  create: (data) => api.post(`${BASE}/create`, data),
  delete: (id) => api.delete(`${BASE}/${id}`),
};

export default dcdcService;
