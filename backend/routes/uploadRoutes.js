// routes/uploadRoutes.js
// ============================================================
// Handles calibration file uploads:
//   POST /api/upload/ins/:id/set/:setName  — single file → single set
//   POST /api/upload/ins/:id/folder        — multiple files → one set per file
//
// Supported formats: .txt, .tsv, .pdf, .docx, .doc
// Column order: Rate | GX | GY | GZ | AX | AY | AZ | GT | AT | ERR_CNT
// ============================================================

const express        = require("express");
const router         = express.Router();
const multer         = require("multer");
const mammoth        = require("mammoth");
const pdfParse       = require("pdf-parse");
const INS            = require("../models/INS");
const authMiddleware = require("../middleware/authMiddleware");


// ─── MULTER CONFIG ────────────────────────────────────────────
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const mimetype = file.mimetype || "";
    const ext = (file.originalname || "").toLowerCase().split(".").pop();
    const allowedMime = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
      "text/tab-separated-values",
      "application/octet-stream"
    ];
    const allowedExt = ["pdf", "docx", "doc", "txt", "tsv"];
    if (allowedMime.includes(mimetype) || allowedExt.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, or TXT files are accepted"), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});


// ─── PARSE A SINGLE LINE INTO A READING OBJECT ───────────────
function parseLineToReading(line) {
  const columns = line.includes("\t")
    ? line.split("\t").map((c) => c.trim())
    : line.split(/\s+/).map((c) => c.trim());
  if (columns.length < 8) return null;
  const rate = parseFloat(columns[0]);
  if (isNaN(rate)) return null;
  const gyroX    = parseFloat(columns[1]);
  const gyroY    = parseFloat(columns[2]);
  const gyroZ    = parseFloat(columns[3]);
  const accX     = parseFloat(columns[4]);
  const accY     = parseFloat(columns[5]);
  const accZ     = parseFloat(columns[6]);
  const temp     = parseFloat(columns[7]);
  const accTemp  = columns[8] !== undefined ? parseFloat(columns[8]) : null;
  const errCount = columns[9] !== undefined ? parseFloat(columns[9]) : null;
  return {
    rate,
    gyroX:    isNaN(gyroX)    ? null : gyroX,
    gyroY:    isNaN(gyroY)    ? null : gyroY,
    gyroZ:    isNaN(gyroZ)    ? null : gyroZ,
    accX:     isNaN(accX)     ? null : accX,
    accY:     isNaN(accY)     ? null : accY,
    accZ:     isNaN(accZ)     ? null : accZ,
    temp:     isNaN(temp)     ? null : temp,
    accTemp:  isNaN(accTemp)  ? null : accTemp,
    errCount: isNaN(errCount) ? null : errCount
  };
}

function parseTxtText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const readings = [];
  for (const line of lines) {
    const reading = parseLineToReading(line);
    if (reading) readings.push(reading);
  }
  if (readings.length === 0) throw new Error("No valid data rows found in the TXT file.");
  readings.sort((a, b) => a.rate - b.rate);
  return readings;
}

function parsePdfDocxText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const readings = [];
  const seenRates = new Set();
  for (const line of lines) {
    const colReading = parseLineToReading(line);
    if (colReading && !seenRates.has(colReading.rate)) {
      seenRates.add(colReading.rate);
      readings.push(colReading);
      continue;
    }
    const nums = line.match(/-?\d+\.?\d*/g);
    if (!nums || nums.length < 8) continue;
    const parsed = nums.map(Number);
    const rate = parsed[0];
    if (!isFinite(rate) || seenRates.has(rate)) continue;
    seenRates.add(rate);
    readings.push({
      rate,
      gyroX:    parsed[1] !== undefined ? parsed[1] : null,
      gyroY:    parsed[2] !== undefined ? parsed[2] : null,
      gyroZ:    parsed[3] !== undefined ? parsed[3] : null,
      accX:     parsed[4] !== undefined ? parsed[4] : null,
      accY:     parsed[5] !== undefined ? parsed[5] : null,
      accZ:     parsed[6] !== undefined ? parsed[6] : null,
      temp:     parsed[7] !== undefined ? parsed[7] : null,
      accTemp:  parsed[8] !== undefined ? parsed[8] : null,
      errCount: parsed[9] !== undefined ? parsed[9] : null
    });
  }
  if (readings.length === 0) throw new Error("No valid data rows found in the file.");
  readings.sort((a, b) => a.rate - b.rate);
  return readings;
}

// ─── HELPER: parse one multer file buffer → readings array ───
async function parseFileBuffer(file) {
  const mimetype = file.mimetype || "";
  const filename  = (file.originalname || "").toLowerCase();
  if (mimetype === "application/pdf" || filename.endsWith(".pdf")) {
    const pdfData = await pdfParse(file.buffer);
    const text    = pdfData.text;
    if (!text || text.trim().length === 0) throw new Error("Could not read text from the PDF.");
    return parsePdfDocxText(text);
  } else if (
    mimetype.includes("wordprocessingml") ||
    mimetype === "application/msword"     ||
    filename.endsWith(".docx")            ||
    filename.endsWith(".doc")
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    const text   = result.value;
    if (!text || text.trim().length === 0) throw new Error("Could not read text from the DOCX file.");
    return parsePdfDocxText(text);
  } else {
    const text = file.buffer.toString("utf-8");
    if (!text || text.trim().length === 0) throw new Error("The TXT file appears to be empty.");
    return parseTxtText(text);
  }
}

// ─── DEFAULT EMPTY READINGS ───────────────────────────────────
const DEFAULT_RATES = [-90, -60, -30, -10, 0, 10, 30, 60, 90];
const buildEmptyReadings = () =>
  DEFAULT_RATES.map((rate) => ({
    rate, gyroX: null, gyroY: null, gyroZ: null,
    accX: null, accY: null, accZ: null,
    temp: null, accTemp: null, errCount: null
  }));


// ─── SINGLE FILE UPLOAD ───────────────────────────────────────
// POST /api/upload/ins/:id/set/:setName
router.post(
  "/ins/:id/set/:setName",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "No file uploaded." });
      const { id, setName } = req.params;
      let parsedReadings;
      try { parsedReadings = await parseFileBuffer(req.file); }
      catch (err) { return res.status(422).json({ message: err.message }); }
      const ins = await INS.findById(id);
      if (!ins) return res.status(404).json({ message: "INS not found" });
      const setIndex = ins.sets.findIndex((s) => s.setName === setName);
      if (setIndex === -1) return res.status(404).json({ message: setName + " not found" });
      ins.sets[setIndex].readings = parsedReadings;
      ins.markModified("sets");
      await ins.save();
      res.json({ message: `Imported ${parsedReadings.length} rows into ${setName}.`, readings: parsedReadings, setName, rowCount: parsedReadings.length });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);


// ─── FOLDER / BATCH UPLOAD ────────────────────────────────────
// POST /api/upload/ins/:id/folder
//
// Each file → its own set (Set1 = file1, Set2 = file2, ... SetN = fileN)
// Sets are auto-created if the INS doesn't have enough.
// Files should be sent sorted by filename from the frontend.
//
router.post(
  "/ins/:id/folder",
  authMiddleware,
  upload.array("files", 50),
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: "No files uploaded." });
      }

      // Filter valid extensions
      const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
      const validFiles = req.files.filter((f) => {
        const ext = (f.originalname || "").toLowerCase().split(".").pop();
        return validExts.includes(ext);
      });

      if (validFiles.length === 0) {
        return res.status(400).json({ message: "No valid data files found (PDF, DOCX, TXT, TSV)." });
      }

      const ins = await INS.findById(id);
      if (!ins) return res.status(404).json({ message: "INS not found" });

      // Auto-create sets until we have enough for all files
      while (ins.sets.length < validFiles.length) {
        ins.sets.push({
          setName:  `Set${ins.sets.length + 1}`,
          readings: buildEmptyReadings()
        });
      }

      // Parse each file → write into matching set by index
      const results = [];
      const errors  = [];

      for (let i = 0; i < validFiles.length; i++) {
        const file    = validFiles[i];
        const setName = ins.sets[i].setName;
        try {
          const readings = await parseFileBuffer(file);
          ins.sets[i].readings = readings;
          results.push({ fileName: file.originalname, setName, rowCount: readings.length });
        } catch (err) {
          errors.push({ fileName: file.originalname, setName, error: err.message });
        }
      }

      ins.markModified("sets");
      await ins.save();

      res.json({
        message:   `Folder import complete: ${results.length} imported, ${errors.length} failed.`,
        imported:  results,
        failed:    errors,
        totalSets: ins.sets.length
      });

    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);


module.exports = router;
