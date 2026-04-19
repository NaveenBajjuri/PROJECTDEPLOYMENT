// routes/dcdcUploadRoutes.js
// ============================================================
// Handles DC-DC calibration file uploads:
//   POST /api/dcdc-upload/dcdc/:id/folder  — multiple files → one set per file
//
// Supported formats: .txt, .tsv, .pdf, .docx, .doc
// Column order: TestPoint | Vin | Vout | Iin | Iout | Efficiency | Temp | Ripple | Load | Freq | ERR_CNT
// ============================================================

const express        = require("express");
const router         = express.Router();
const multer         = require("multer");
const mammoth        = require("mammoth");
const pdfParse       = require("pdf-parse");
const DCDC           = require("../models/DCDC");
const authMiddleware = require("../middleware/authMiddleware");
const { buildEmptyReadings } = require("../controllers/dcdcController");

// ─── MULTER CONFIG ────────────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const ext = (file.originalname || "").toLowerCase().split(".").pop();
    const allowedExt = ["pdf", "docx", "doc", "txt", "tsv"];
    if (allowedExt.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, TXT or TSV files are accepted"), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ─── PARSE A SINGLE LINE INTO A DCDC READING ─────────────────
// Expected: TestPoint | Vin | Vout | Iin | Iout | Efficiency | Temp | Ripple | Load | Freq | ERR_CNT
function parseLineToReading(line) {
  const cols = line.includes("\t")
    ? line.split("\t").map((c) => c.trim())
    : line.split(/\s+/).map((c) => c.trim());
  if (cols.length < 5) return null;
  const testPoint = parseFloat(cols[0]);
  if (isNaN(testPoint)) return null;
  return {
    testPoint,
    vin:        cols[1] !== undefined ? (isNaN(parseFloat(cols[1]))  ? null : parseFloat(cols[1]))  : null,
    vout:       cols[2] !== undefined ? (isNaN(parseFloat(cols[2]))  ? null : parseFloat(cols[2]))  : null,
    iin:        cols[3] !== undefined ? (isNaN(parseFloat(cols[3]))  ? null : parseFloat(cols[3]))  : null,
    iout:       cols[4] !== undefined ? (isNaN(parseFloat(cols[4]))  ? null : parseFloat(cols[4]))  : null,
    efficiency: cols[5] !== undefined ? (isNaN(parseFloat(cols[5]))  ? null : parseFloat(cols[5]))  : null,
    temp:       cols[6] !== undefined ? (isNaN(parseFloat(cols[6]))  ? null : parseFloat(cols[6]))  : null,
    ripple:     cols[7] !== undefined ? (isNaN(parseFloat(cols[7]))  ? null : parseFloat(cols[7]))  : null,
    load:       cols[8] !== undefined ? (isNaN(parseFloat(cols[8]))  ? null : parseFloat(cols[8]))  : null,
    freq:       cols[9] !== undefined ? (isNaN(parseFloat(cols[9]))  ? null : parseFloat(cols[9]))  : null,
    errCount:   cols[10] !== undefined ? (isNaN(parseFloat(cols[10])) ? null : parseFloat(cols[10])) : null
  };
}

function parseTxtText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const readings = [];
  for (const line of lines) {
    const r = parseLineToReading(line);
    if (r) readings.push(r);
  }
  if (readings.length === 0) throw new Error("No valid data rows found in the TXT file.");
  readings.sort((a, b) => a.testPoint - b.testPoint);
  return readings;
}

function parsePdfDocxText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const readings = [];
  const seen = new Set();
  for (const line of lines) {
    const r = parseLineToReading(line);
    if (r && !seen.has(r.testPoint)) {
      seen.add(r.testPoint);
      readings.push(r);
    }
  }
  if (readings.length === 0) throw new Error("No valid data rows found.");
  readings.sort((a, b) => a.testPoint - b.testPoint);
  return readings;
}

// ─── FOLDER UPLOAD ────────────────────────────────────────────
// POST /api/dcdc-upload/dcdc/:id/folder
// Multiple files, each file → one Set
router.post("/dcdc/:id/folder", authMiddleware, upload.array("files", 50), async (req, res) => {
  try {
    const dcdc = await DCDC.findById(req.params.id);
    if (!dcdc) return res.status(404).json({ message: "DC-DC not found" });

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
    const sortedFiles = req.files
      .filter((f) => validExts.includes(f.originalname.toLowerCase().split(".").pop()))
      .sort((a, b) => a.originalname.localeCompare(b.originalname));

    if (sortedFiles.length === 0) {
      return res.status(400).json({ message: "No valid files found (PDF, DOCX, TXT, TSV only)" });
    }

    const results = [];
    const errors  = [];

    for (let i = 0; i < sortedFiles.length; i++) {
      const file = sortedFiles[i];
      const targetSetName = `Set${i + 1}`;
      const ext = file.originalname.toLowerCase().split(".").pop();

      try {
        let readings;

        if (ext === "txt" || ext === "tsv") {
          const text = file.buffer.toString("utf-8");
          readings = parseTxtText(text);
        } else if (ext === "pdf") {
          const data = await pdfParse(file.buffer);
          readings = parsePdfDocxText(data.text);
        } else if (ext === "docx" || ext === "doc") {
          const result = await mammoth.extractRawText({ buffer: file.buffer });
          readings = parsePdfDocxText(result.value);
        } else {
          errors.push(`${file.originalname}: unsupported format`);
          continue;
        }

        const existingIdx = dcdc.sets.findIndex((s) => s.setName === targetSetName);
        if (existingIdx !== -1) {
          dcdc.sets[existingIdx].readings = readings;
        } else {
          while (dcdc.sets.length < i) {
            const placeholderName = `Set${dcdc.sets.length + 1}`;
            dcdc.sets.push({ setName: placeholderName, readings: buildEmptyReadings() });
          }
          dcdc.sets.push({ setName: targetSetName, readings });
        }

        results.push({ file: file.originalname, set: targetSetName, rows: readings.length });
      } catch (parseErr) {
        errors.push(`${file.originalname}: ${parseErr.message}`);
      }
    }

    dcdc.markModified("sets");
    await dcdc.save();

    res.json({
      message: `Processed ${results.length} file(s)`,
      results,
      errors,
      dcdc
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
