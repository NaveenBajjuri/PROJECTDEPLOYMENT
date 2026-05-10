// ============================================================
// constants/index.js — SINGLE SOURCE OF TRUTH FOR ALL CONSTANTS
// ============================================================
const env = (() => {
  try {
    return require("../config/env");
  } catch {
    return {};
  }
})();

// ─── Upload ───────────────────────────────────────────────────
const ALLOWED_UPLOAD_EXTENSIONS = ["pdf", "docx", "doc", "txt", "tsv"];
const MAX_FILE_SIZE_BYTES = env.MAX_FILE_SIZE_BYTES || 50 * 1024 * 1024; // 50 MB
const MAX_TOTAL_UPLOAD_BYTES = env.MAX_TOTAL_UPLOAD_BYTES || 500 * 1024 * 1024; // 500 MB
const MAX_FILES_PER_BATCH = env.MAX_FILES_PER_BATCH || 100_000;

// ─── Profile ──────────────────────────────────────────────────
const MAX_PHOTO_BASE64_LENGTH = 2 * 1024 * 1024; // 2 MB base64 cap for profile photos

// ─── Auth ─────────────────────────────────────────────────────
const BCRYPT_SALT_ROUNDS = 10;
const JWT_EXPIRY = "7d";

// ─── Validation regexes ───────────────────────────────────────
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const MOBILE_REGEX = /^[0-9]{10}$/;

// ─── Roles ────────────────────────────────────────────────────
const ALL_ROLES = [
  "SuperAdmin",
  "Admin",
  "Technician",
  "Scientist",
  "Student",
  "Lab Manager",
  "Operator",
];

// Public self-registration — SuperAdmin and Admin are excluded
const REGISTERABLE_ROLES = ["Technician", "Scientist", "Student", "Lab Manager", "Operator"];

// Admin can assign these roles
const ADMIN_ASSIGNABLE_ROLES = [
  "Technician",
  "Scientist",
  "Student",
  "Lab Manager",
  "Operator",
  "Admin",
];

// SuperAdmin can assign these roles (same as Admin — SuperAdmin itself is only created via seed)
const SUPERADMIN_ASSIGNABLE_ROLES = [
  "Technician",
  "Scientist",
  "Student",
  "Lab Manager",
  "Operator",
  "Admin",
];

// ─── Device defaults ─────────────────────────────────────────
const INS_DEFAULT_RATES = [-90, -45, -35, -20, -10, -5, 0, 5, 10, 20, 35, 45, 90];
const DEVICE_DEFAULT_TEST_POINTS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

module.exports = {
  // Upload
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  MAX_TOTAL_UPLOAD_BYTES,
  MAX_FILES_PER_BATCH,
  MAX_PHOTO_BASE64_LENGTH,
  // Auth
  BCRYPT_SALT_ROUNDS,
  JWT_EXPIRY,
  // Validation
  EMAIL_REGEX,
  PASSWORD_REGEX,
  MOBILE_REGEX,
  // Roles
  ALL_ROLES,
  REGISTERABLE_ROLES,
  ADMIN_ASSIGNABLE_ROLES,
  SUPERADMIN_ASSIGNABLE_ROLES,
  // Device
  INS_DEFAULT_RATES,
  DEVICE_DEFAULT_TEST_POINTS,
};
