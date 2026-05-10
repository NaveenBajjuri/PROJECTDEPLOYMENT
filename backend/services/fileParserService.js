// ============================================================
// services/fileParserService.js — PURE FILE PARSING LOGIC
// ============================================================
// UPDATED to support your actual file format:
//
// Your format — ONE FILE PER AXIS per set:
//   gx.txt → gyro X readings
//   gy.txt → gyro Y readings
//   gz.txt → gyro Z readings
//   ax.txt → accel X readings
//   ay.txt → accel Y readings
//   az.txt → accel Z readings
//
// File content structure:
//   Row 1:  Rates   GX   GX   GX   GX   GX   GX   ← header (skipped)
//   Row 2:  -90     2.4  5.45 9.87 2.32 10.21 1.53 ← rate + multiple readings
//   Row 3:  -45     1.2  3.1  5.19 ...
//
// So each row = one rate value + N repeated measurements of that axis.
//
// On-demand assembly (when compute is requested):
//   All 6 axis files for a set are read from disk,
//   merged by rate into a combined readings array:
//   [{ rate: -90, gyroX: avg, gyroY: avg, gyroZ: avg,
//                accX: avg,  accY: avg,  accZ: avg }, ...]
// ============================================================

const fs = require("fs");
const path = require("path");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");

// ─── Known axis filename → field name mapping ─────────────────
// Supports both lowercase and uppercase filenames
const AXIS_MAP = {
  gx: "gyroX",
  gy: "gyroY",
  gz: "gyroZ",
  ax: "accX",
  ay: "accY",
  az: "accZ",
};

// Detect which axis a filename belongs to
// e.g. "gx.txt" → "gyroX", "GX.txt" → "gyroX", "gyroX.txt" → "gyroX"
const detectAxis = (filename) => {
  const base = path.basename(filename, path.extname(filename)).toLowerCase();
  // Direct map: gx, gy, gz, ax, ay, az
  if (AXIS_MAP[base]) return AXIS_MAP[base];
  // Long names: gyrox, gyroy, gyroz, accelx, accely, accelz, accx, accy, accz
  if (base === "gyrox" || base === "gyro_x") return "gyroX";
  if (base === "gyroy" || base === "gyro_y") return "gyroY";
  if (base === "gyroz" || base === "gyro_z") return "gyroZ";
  if (base === "accelx" || base === "accel_x" || base === "accx" || base === "acc_x") return "accX";
  if (base === "accely" || base === "accel_y" || base === "accy" || base === "acc_y") return "accY";
  if (base === "accelz" || base === "accel_z" || base === "accz" || base === "acc_z") return "accZ";
  return null; // unknown axis file
};

// ─── Parse a single-axis .txt file ───────────────────────────
// Returns: [{ rate: -90, values: [2.4, 5.45, 9.87, ...] }, ...]
// Row 1 is the header — skipped automatically (parseFloat("Rates") = NaN)
const parseSingleAxisText = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const rows = [];

  for (const line of lines) {
    const cols = line.includes("\t")
      ? line.split("\t").map((c) => c.trim())
      : line.split(/\s+/).map((c) => c.trim());

    const rate = parseFloat(cols[0]);
    if (isNaN(rate)) continue; // skips header row and any blank/label rows

    const values = cols
      .slice(1)
      .map(Number)
      .filter((v) => !isNaN(v));

    if (values.length > 0) {
      rows.push({ rate, values });
    }
  }

  if (!rows.length) throw new Error("No valid data rows found in file.");

  // Sort by rate ascending
  rows.sort((a, b) => a.rate - b.rate);
  return rows;
};

// ─── Average of an array of numbers ──────────────────────────
const avg = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null);

// ─── Extract raw text from a buffer ──────────────────────────
const textFromBuffer = async (buffer, filename) => {
  const ext = (filename || "").toLowerCase().split(".").pop();
  if (ext === "txt" || ext === "tsv") return buffer.toString("utf8");
  if (ext === "pdf") {
    const data = await pdfParse(buffer);
    if (!data.text?.trim()) throw new Error("Could not read text from the PDF.");
    return data.text;
  }
  if (ext === "docx" || ext === "doc") {
    const result = await mammoth.extractRawText({ buffer });
    if (!result.value?.trim()) throw new Error("Could not read text from the DOCX file.");
    return result.value;
  }
  throw new Error(`Unsupported file type: .${ext}`);
};

// ─── Extract raw text from a file path ───────────────────────
const textFromPath = async (filePath) => {
  const buffer = await fs.promises.readFile(filePath);
  return textFromBuffer(buffer, filePath);
};

// ============================================================
// PUBLIC API — PER-AXIS (your format)
// ============================================================

/**
 * Parse a single axis file buffer.
 * @param {{ buffer: Buffer, originalname: string }} file
 * @returns {{ axisField: string, rows: Array<{rate, values}> }}
 */
const parseAxisFile = async (file) => {
  const axisField = detectAxis(file.originalname);
  if (!axisField) {
    throw new Error(
      `Cannot determine axis from filename "${file.originalname}". ` +
        `Expected names like gx.txt, gy.txt, gz.txt, ax.txt, ay.txt, az.txt`
    );
  }
  const text = await textFromBuffer(file.buffer, file.originalname);
  const rows = parseSingleAxisText(text);
  return { axisField, rows };
};

/**
 * Parse a single axis file from disk path.
 * @param {string} absPath
 * @returns {{ axisField: string, rows: Array<{rate, values}> }}
 */
const parseAxisFromPath = async (absPath) => {
  const axisField = detectAxis(path.basename(absPath));
  if (!axisField) {
    throw new Error(`Cannot determine axis from filename "${path.basename(absPath)}".`);
  }
  const text = await textFromPath(absPath);
  const rows = parseSingleAxisText(text);
  return { axisField, rows };
};

/**
 * Merge multiple axis parse results into a combined readings array.
 * Each entry: { rate, gyroX, gyroY, gyroZ, accX, accY, accZ }
 * Multiple values per rate are averaged.
 *
 * @param {Array<{ axisField: string, rows: Array<{rate, values}> }>} axisResults
 * @returns {Array<{ rate, gyroX, gyroY, gyroZ, accX, accY, accZ }>}
 */
const mergeAxisResults = (axisResults) => {
  // Collect all unique rates across all axes
  const rateMap = new Map(); // rate → { gyroX: [...], gyroY: [...], ... }

  for (const { axisField, rows } of axisResults) {
    for (const { rate, values } of rows) {
      if (!rateMap.has(rate)) {
        rateMap.set(rate, { gyroX: [], gyroY: [], gyroZ: [], accX: [], accY: [], accZ: [] });
      }
      // Push all repeated values for this axis at this rate
      rateMap.get(rate)[axisField].push(...values);
    }
  }

  // Build final merged array — average the repeated values
  const merged = [];
  for (const [rate, axisData] of rateMap) {
    merged.push({
      rate,
      gyroX: avg(axisData.gyroX),
      gyroY: avg(axisData.gyroY),
      gyroZ: avg(axisData.gyroZ),
      accX: avg(axisData.accX),
      accY: avg(axisData.accY),
      accZ: avg(axisData.accZ),
    });
  }

  // Sort by rate ascending
  merged.sort((a, b) => a.rate - b.rate);
  return merged;
};

/**
 * Parse ALL axis files in a set (from buffers) and merge into readings.
 * Used during upload validation.
 * @param {Array<{ buffer, originalname }>} files — all 6 axis files for a set
 * @returns {Array<{ rate, gyroX, gyroY, gyroZ, accX, accY, accZ }>}
 */
const parseINSSetFiles = async (files) => {
  const axisResults = await Promise.all(files.map(parseAxisFile));
  return mergeAxisResults(axisResults);
};

/**
 * Parse ALL axis files in a set (from disk paths) and merge into readings.
 * Used on-demand when ML compute is triggered.
 * @param {Map<string, string>|Object} filesMap — Map of filename → stored rel path
 * @param {Function} getAbsPath — storageService.getAbsolutePath
 * @returns {Array<{ rate, gyroX, gyroY, gyroZ, accX, accY, accZ }>}
 */
const parseINSSetFromPaths = async (filesMap, getAbsPath) => {
  // Normalise to plain object
  const entries = filesMap instanceof Map ? [...filesMap.entries()] : Object.entries(filesMap);

  const axisResults = [];
  for (const [filename, relPath] of entries) {
    const axisField = detectAxis(filename);
    if (!axisField) continue; // skip non-axis files silently
    const absPath = getAbsPath(relPath);
    const text = await textFromPath(absPath);
    const rows = parseSingleAxisText(text);
    axisResults.push({ axisField, rows });
  }

  if (!axisResults.length) {
    throw new Error("No axis files found in this set. Expected gx, gy, gz, ax, ay, az.");
  }

  return mergeAxisResults(axisResults);
};

// ============================================================
// LEGACY API — kept for backward compat (single combined file)
// ============================================================
// These are used if someone uploads one file with all axes together.
// Format: Rate | GX | GY | GZ | AX | AY | AZ | ...

const splitLine = (line) =>
  line.includes("\t")
    ? line.split("\t").map((c) => c.trim())
    : line.split(/\s+/).map((c) => c.trim());

const toNum = (val) => (val !== undefined && !isNaN(parseFloat(val)) ? parseFloat(val) : null);

const parseINSLine = (line) => {
  const cols = splitLine(line);
  if (cols.length < 4) return null;
  const rate = parseFloat(cols[0]);
  if (isNaN(rate)) return null;
  return {
    rate,
    gyroX: toNum(cols[1]),
    gyroY: toNum(cols[2]),
    gyroZ: toNum(cols[3]),
    accX: toNum(cols[4]),
    accY: toNum(cols[5]),
    accZ: toNum(cols[6]),
    temp: toNum(cols[7]),
    accTemp: toNum(cols[8]),
    errCount: toNum(cols[9]),
  };
};

const parseDCDCLine = (line) => {
  const cols = splitLine(line);
  if (cols.length < 5) return null;
  const testPoint = parseFloat(cols[0]);
  if (isNaN(testPoint)) return null;
  return {
    testPoint,
    vin: toNum(cols[1]),
    vout: toNum(cols[2]),
    iin: toNum(cols[3]),
    iout: toNum(cols[4]),
    efficiency: toNum(cols[5]),
    temp: toNum(cols[6]),
    ripple: toNum(cols[7]),
    load: toNum(cols[8]),
    freq: toNum(cols[9]),
    errCount: toNum(cols[10]),
  };
};

const parseIMULine = (line) => {
  const cols = splitLine(line);
  if (cols.length < 4) return null;
  const testPoint = parseFloat(cols[0]);
  if (isNaN(testPoint)) return null;
  return {
    testPoint,
    accelX: toNum(cols[1]),
    accelY: toNum(cols[2]),
    accelZ: toNum(cols[3]),
    gyroX: toNum(cols[4]),
    gyroY: toNum(cols[5]),
    gyroZ: toNum(cols[6]),
    magX: toNum(cols[7]),
    magY: toNum(cols[8]),
    magZ: toNum(cols[9]),
    errCount: toNum(cols[10]),
  };
};

const textToReadings = (text, lineParser) => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const readings = [];
  for (const line of lines) {
    const r = lineParser(line);
    if (r) readings.push(r);
  }
  if (!readings.length) throw new Error("No valid data rows found in the file.");
  const sortKey = readings[0].rate !== undefined ? "rate" : "testPoint";
  readings.sort((a, b) => a[sortKey] - b[sortKey]);
  return readings;
};

const parseINSFile = async (file) => {
  const text = await textFromBuffer(file.buffer, file.originalname);
  return textToReadings(text, parseINSLine);
};
const parseDCDCFile = async (file) => {
  const text = await textFromBuffer(file.buffer, file.originalname);
  return textToReadings(text, parseDCDCLine);
};
const parseIMUFile = async (file) => {
  const text = await textFromBuffer(file.buffer, file.originalname);
  return textToReadings(text, parseIMULine);
};
const parseINSFromPath = async (absPath) => {
  const text = await textFromPath(absPath);
  return textToReadings(text, parseINSLine);
};
const parseDCDCFromPath = async (absPath) => {
  const text = await textFromPath(absPath);
  return textToReadings(text, parseDCDCLine);
};
const parseIMUFromPath = async (absPath) => {
  const text = await textFromPath(absPath);
  return textToReadings(text, parseIMULine);
};

module.exports = {
  // ── NEW: per-axis format (your format) ──
  detectAxis,
  parseAxisFile,
  parseAxisFromPath,
  mergeAxisResults,
  parseINSSetFiles,
  parseINSSetFromPaths,
  // ── LEGACY: single combined file ──
  parseINSFile,
  parseDCDCFile,
  parseIMUFile,
  parseINSFromPath,
  parseDCDCFromPath,
  parseIMUFromPath,
};
