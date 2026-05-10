// ============================================================
// services/storageService.js — ABSTRACT STORAGE LAYER
// ============================================================
// This is the single abstraction point for ALL file I/O.
// Swap this file to migrate to S3, GridFS, or any other backend.
//
// Current implementation: local filesystem (Docker volume mount)
//
// Future migrations:
//   S3:     replace saveFile/deleteFile with @aws-sdk/client-s3
//   GridFS: replace with mongoose GridFSBucket calls
//
// Contract (never changes regardless of backend):
//   saveFile(buffer, destPath)  → writes buffer, returns storedRelPath
//   fileExists(relPath)         → boolean
//   deleteFile(relPath)         → removes file
//   getAbsolutePath(relPath)    → full OS path (for streaming)
//   getUploadRoot()             → base directory string
// ============================================================

const fs = require("fs");
const path = require("path");

// ─── Root upload directory ────────────────────────────────────
// Docker volume is mounted at /app/uploads inside container.
// Locally resolves to <project>/backend/uploads.
const UPLOAD_ROOT = process.env.UPLOAD_ROOT
  ? path.resolve(process.env.UPLOAD_ROOT)
  : path.join(__dirname, "..", "uploads");

// Ensure root exists at startup
if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

// ─── Internal helpers ─────────────────────────────────────────
const ensureDir = (filePath) => {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

// Relative path = everything after the parent of UPLOAD_ROOT
// e.g. /app/uploads/ins/INS001/set1/f.txt → uploads/ins/INS001/set1/f.txt
const toRelativePath = (absPath) =>
  path.relative(path.join(UPLOAD_ROOT, ".."), absPath).replace(/\\/g, "/");

const toAbsolutePath = (relPath) => path.join(UPLOAD_ROOT, "..", relPath);

// ─── Public API ───────────────────────────────────────────────

/**
 * Write buffer to destPath (relative to uploads/).
 * Returns the stored relative path for MongoDB.
 * @param {Buffer} buffer
 * @param {string} destPath  e.g. "ins/INS001/set1/gyroX.txt"
 * @returns {Promise<string>} relative path
 */
const saveFile = async (buffer, destPath) => {
  const absPath = path.join(UPLOAD_ROOT, destPath);
  ensureDir(absPath);
  await fs.promises.writeFile(absPath, buffer);
  return toRelativePath(absPath);
};

/**
 * Check whether a stored relative path exists on disk.
 * @param {string} relPath  — as stored in MongoDB
 */
const fileExists = (relPath) => {
  return fs.existsSync(toAbsolutePath(relPath));
};

/**
 * Delete a file by its stored relative path.
 * Silently succeeds if file does not exist.
 * @param {string} relPath
 */
const deleteFile = async (relPath) => {
  const absPath = toAbsolutePath(relPath);
  if (fs.existsSync(absPath)) {
    await fs.promises.unlink(absPath);
  }
};

/**
 * Resolve a stored relative path to its absolute path on disk.
 * Use for piping file content to a response stream.
 * @param {string} relPath
 * @returns {string}
 */
const getAbsolutePath = (relPath) => toAbsolutePath(relPath);

/** Return the upload root directory. */
const getUploadRoot = () => UPLOAD_ROOT;

module.exports = {
  saveFile,
  fileExists,
  deleteFile,
  getAbsolutePath,
  getUploadRoot,
  UPLOAD_ROOT,
};
