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
  addSet: (id) => api.post(`${BASE}/${id}/addset`),
  updateData: (id, setName, readings) => api.put(`${BASE}/${id}/data`, { setName, readings }),
};

export default dcdcService;
