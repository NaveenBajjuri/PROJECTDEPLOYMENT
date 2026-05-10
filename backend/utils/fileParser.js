// ============================================================
// utils/fileParser.js — BACKWARD COMPAT SHIM
// ============================================================
// The real parsing logic now lives in services/fileParserService.js
// This file re-exports the buffer-based functions so any code
// that still imports from utils/fileParser continues to work.
// ============================================================

const { parseINSFile, parseDCDCFile, parseIMUFile } = require("../services/fileParserService");

module.exports = { parseINSFile, parseDCDCFile, parseIMUFile };
