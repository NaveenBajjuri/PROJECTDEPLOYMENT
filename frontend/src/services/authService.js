// ============================================================
// services/authService.js — AUTH API CALLS
// ============================================================

import api from "../api/api";

const authService = {
  login: (credentials) => api.post("/api/users/login", credentials),
  register: (userData) => api.post("/api/users/register", userData),
};

export default authService;
