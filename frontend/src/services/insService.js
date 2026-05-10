// ============================================================
// services/insService.js — INS API CALLS
// All frontend→backend communication for INS feature
// ============================================================

import api from "../api/api";

const BASE = "/api/ins";
const UPLOAD_BASE = "/api/upload";

const insService = {
  getAll: () => api.get(`${BASE}/all`),
  getById: (id) => api.get(`${BASE}/${id}`),
  create: (data) => api.post(`${BASE}/create`, data),
  delete: (id) => api.delete(`${BASE}/${id}`),
  updateScenario: (id, scenario) => api.put(`${BASE}/${id}/scenario`, { scenario }),
  addSet: (id) => api.post(`${BASE}/${id}/addset`),
  updateData: (id, data) => api.put(`${BASE}/${id}/data`, data),
  saveSet: (id, data) => api.post(`${BASE}/${id}/saveset`, data),
  computeSet: (id, setName, readings) =>
    api.post(`${BASE}/${id}/set/${setName}/compute`, readings ? { readings } : {}),
  computeAll: (id) => api.post(`${BASE}/${id}/compute-all`),

  // Upload all 6 axis files for ONE set — stores file paths in DB (not arrays)
  uploadSetFiles: (id, setName, formData) =>
    api.post(`${UPLOAD_BASE}/ins/${id}/set/${setName}/folder`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadFile: (id, setName, formData) =>
    api.post(`${UPLOAD_BASE}/ins/${id}/set/${setName}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadFolder: (id, formData) =>
    api.post(`${UPLOAD_BASE}/ins/${id}/folder`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  saveOutput: (id, outputData) => api.post(`${BASE}/${id}/save-output`, { outputData }),
  saveCalibration: (id) => api.post(`${BASE}/${id}/save-calibration`),
  getSetReadings: (id, setName) =>
    api.get(`${BASE}/${id}/set/${encodeURIComponent(setName)}/readings`),
};

export default insService;
