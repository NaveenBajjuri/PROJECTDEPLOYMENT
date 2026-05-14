// ============================================================
// constants/index.js — FRONTEND CONSTANTS
// ============================================================
// API_BASE_URL is intentionally empty string.
// This means all API calls go to the SAME host/IP that served
// the frontend page — no hardcoded IP or port anywhere.
//
// How it works in every environment:
//
//   Local dev (npm start):
//     Frontend: http://localhost:3000
//     API call: /api/ins  → browser sends to http://localhost:3000/api/ins
//     React proxy in package.json forwards /api/ → http://localhost:5000
//
//   Docker (same machine):
//     Frontend: http://localhost:3000  (nginx on port 3000)
//     API call: /api/ins  → nginx proxies to http://backend:5000/api/ins
//
//   DRDO intranet server (any IP):
//     Frontend: http://192.168.1.100  OR  http://ins.rci.drdo.in
//     API call: /api/ins  → nginx on SAME server proxies to backend
//     No IP change needed — works on ANY machine automatically
// ============================================================

export const API_BASE_URL = ""; // always relative — works everywhere

export const USER_ROLES = [
  "SuperAdmin",
  "Admin",
  "Technician",
  "Scientist",
  "Student",
  "Lab Manager",
  "Operator",
];
export const REGISTERABLE_ROLES = ["Technician", "Scientist", "Student", "Lab Manager", "Operator"];
export const ADMIN_ASSIGNABLE_ROLES = [
  "Admin",
  "Technician",
  "Scientist",
  "Student",
  "Lab Manager",
  "Operator",
];
export const SUPERADMIN_ASSIGNABLE_ROLES = [
  "Admin",
  "Technician",
  "Scientist",
  "Student",
  "Lab Manager",
  "Operator",
];

export const ROUTES = {
  LOGIN: "/",
  REGISTER: "/signup",
  DASHBOARD: "/dashboard",
  ADMIN: "/admin",
  SUPER_ADMIN: "/super-admin",
  INS: "/ins",
  INS_CREATE: "/create-ins",
  INS_DETAIL: "/ins/:id",
  DCDC: "/dcdc",
  DCDC_CREATE: "/create-dcdc",
  DCDC_DETAIL: "/dcdc/:id",
  IMU: "/imu",
  IMU_CREATE: "/create-imu",
  IMU_DETAIL: "/imu/:id",
  CABLE_HARNESS: "/cable-harness",
  CABLE_HARNESS_CREATE: "/create-cable-harness",
  CABLE_HARNESS_DETAIL: "/cable-harness/:id",
  CALIBRATION: "/calibration",
  VENDOR: "/vendor",
  VENDOR_DETAIL: "/vendor/:id",
  DEMANDS: "/demands",
  PROFILE: "/profile",
};

export const MODULE_ROUTES = {
  ins: "/ins",
  dcdc: "/dcdc",
  imu: "/imu",
  cableHarness: "/cable-harness",
  calibration: "/calibration",
  vendor: "/vendor",
  demands: "/demands",
  approvals: "/admin",
  users: "/admin",
  dashboard: "/dashboard",
};
