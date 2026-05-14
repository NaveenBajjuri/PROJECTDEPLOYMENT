// ============================================================
// services/imuService.js — IMU API CALLS
// ============================================================

import api from "../api/api";

const BASE = "/api/imu";

const imuService = {
  getAll: () => api.get(`${BASE}/all`),
  getById: (id) => api.get(`${BASE}/${id}`),
  create: (data) => api.post(`${BASE}/create`, data),
  delete: (id) => api.delete(`${BASE}/${id}`),
};

export default imuService;
