// ============================================================
// config/env.js — CENTRALIZED ENVIRONMENT CONFIGURATION
// ============================================================
// Single source of truth for all env vars.
// Works across local dev, Docker, and DRDO intranet
// without ANY code changes — only .env values differ.
// ============================================================

const parseMB = (val, defaultMB) =>
  val ? parseInt(val, 10) * 1024 * 1024 : defaultMB * 1024 * 1024;

// CORS: comma-separated origins → array
// e.g. "http://192.168.1.100,http://ins.rci.drdo.in"
const parseCorsOrigins = (raw) => {
  if (!raw) return ["http://localhost:3000"];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
};

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGO_URI: process.env.MONGO_URI || "mongodb://localhost:27017/ins_db",
  JWT_SECRET: process.env.JWT_SECRET || "change_in_production_min_32_chars",
  ML_SERVICE_URL: process.env.ML_SERVICE_URL || "http://localhost:8000",

  // CORS origins — multiple allowed for intranet (IP + hostname)
  CORS_ORIGINS: parseCorsOrigins(process.env.FRONTEND_URL),

  // Upload storage root
  // Docker:  set UPLOAD_ROOT=/app/uploads in compose
  // Local:   leave unset → storageService defaults to backend/uploads/
  UPLOAD_ROOT: process.env.UPLOAD_ROOT || null,

  // Upload limits — overridable via .env
  MAX_FILE_SIZE_BYTES: parseMB(process.env.MAX_FILE_SIZE_MB, 50), // 50 MB per file
  MAX_TOTAL_UPLOAD_BYTES: parseMB(process.env.MAX_TOTAL_UPLOAD_MB, 500), // 500 MB per batch
  MAX_FILES_PER_BATCH: parseInt(process.env.MAX_FILES_PER_BATCH, 10) || 100_000,

  // SuperAdmin seed
  SUPERADMIN_USERNAME: process.env.SUPERADMIN_USERNAME || "superadmin",
  SUPERADMIN_EMAIL: process.env.SUPERADMIN_EMAIL || "superadmin@rci.drdo.in",
  SUPERADMIN_PASSWORD: process.env.SUPERADMIN_PASSWORD || null,
  SUPERADMIN_MOBILE: process.env.SUPERADMIN_MOBILE || "9000000000",
};

// Fail fast in production if critical vars are missing
if (env.NODE_ENV === "production") {
  const required = ["MONGO_URI", "JWT_SECRET", "SUPERADMIN_PASSWORD"];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`❌ Missing required env vars: ${missing.join(", ")}`);
    process.exit(1);
  }
  if (env.JWT_SECRET.length < 32) {
    console.error("❌ JWT_SECRET must be at least 32 characters in production");
    process.exit(1);
  }
}

module.exports = env;
