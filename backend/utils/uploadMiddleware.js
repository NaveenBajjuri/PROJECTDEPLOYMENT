// ============================================================
// utils/uploadMiddleware.js — MULTER WITH TWO STORAGE MODES
// ============================================================
// memoryStorage  → single-set upload (≤20 files, instant)
// diskStorage    → batch upload (thousands of sets, streams to disk)
// ============================================================

const multer = require("multer");
const path = require("path");
const fs = require("fs");
const {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_BATCH,
} = require("../constants");
const { UPLOAD_ROOT } = require("../services/storageService");

// Staging dir — batch files land here, uploadService moves them to final path
const STAGING_DIR = path.join(UPLOAD_ROOT, "_staging");
if (!fs.existsSync(STAGING_DIR)) fs.mkdirSync(STAGING_DIR, { recursive: true });

const fileFilter = (_req, file, cb) => {
  const ext = (file.originalname || "").toLowerCase().split(".").pop();
  ALLOWED_UPLOAD_EXTENSIONS.includes(ext)
    ? cb(null, true)
    : cb(new Error(`Only ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")} files are accepted`), false);
};

// ── Memory storage — for single-set uploads (6 axis files) ───
const createMemoryUpload = () =>
  multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 20 },
  });

// ── Disk storage — for batch uploads (thousands of sets) ─────
// Streams directly to disk — RAM usage stays near zero
const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, STAGING_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}_${Math.random().toString(36).slice(2)}_`;
    const safe = file.originalname.replace(/[^a-zA-Z0-9._\-]/g, "_");
    cb(null, unique + safe);
  },
});

const createDiskUpload = () =>
  multer({
    storage: diskStorage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE_BYTES, files: MAX_FILES_PER_BATCH },
  });

// Default export = memory (backward compat for single-set routes)
const createUploadMiddleware = createMemoryUpload;
module.exports = createUploadMiddleware;
module.exports.createMemoryUpload = createMemoryUpload;
module.exports.createDiskUpload = createDiskUpload;
module.exports.STAGING_DIR = STAGING_DIR;
