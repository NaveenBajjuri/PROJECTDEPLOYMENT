// ============================================================
// services/profileService.js — PROFILE & ADMIN USER API CALLS
// ============================================================

import api from "../api/api";

export const profileService = {
  getMe: () => api.get("/api/profile/me"),
  update: (data) => api.put("/api/profile/update", data),
  updatePhoto: (photo) => api.put("/api/profile/photo", { photo }),
  changePassword: (data) => api.put("/api/profile/password", data),
};

export const userAdminService = {
  getPending: () => api.get("/api/users/pending"),
  getAll: () => api.get("/api/users/"),
  approve: (id) => api.put(`/api/users/approve/${id}`),
  reject: (id) => api.put(`/api/users/reject/${id}`),
  changeRole: (id, role) => api.put(`/api/users/change-role/${id}`, { role }),
};
