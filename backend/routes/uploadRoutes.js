// routes/uploadRoutes.js
// UPDATED: Now handles ALL three file formats:
//   1. .txt  — tab/space separated, any number of rows, with/without header
//   2. .pdf  — text-based PDF (not scanned images)
//   3. .docx — Word document with a data table
//
// For PDF and DOCX: scans for lines with 8+ numbers (original format)
// For TXT: reads columns by position (tab or space separated)
//
// Column order in all files must be:
//   Rate | GX | GY | GZ | AX | AY | AZ | GT | [AT] | [ERR_CNT]
//
// The header row (if any) is automatically skipped in all formats.
// Rows are sorted by Rate after parsing.

const express        = require("express");
const router         = express.Router();
const multer         = require("multer");
const mammoth        = require("mammoth");
const pdfParse       = require("pdf-parse");
const INS            = require("../models/INS");
const authMiddleware = require("../middleware/authMiddleware");


// ─── MULTER CONFIG ────────────────────────────────────────────
// Store uploaded file in RAM — no disk writes needed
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
      "application/octet-stream"   // some OS send .txt files as this
    ];
    const allowedExt = ["pdf", "docx", "doc", "txt", "tsv"];

    if (allowedMime.includes(mimetype) || allowedExt.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, or TXT files are accepted"), false);
    }
  },

  limits: { fileSize: 10 * 1024 * 1024 }  // 10 MB max
});


// ─── PARSE A SINGLE LINE INTO A READING OBJECT ───────────────
// Takes one line of text and a split method, returns a reading or null.
// columns[0] = Rate, [1]=GX, [2]=GY, [3]=GZ, [4]=AX, [5]=AY, [6]=AZ, [7]=GT, [8]=AT, [9]=ERR_CNT
function parseLineToReading(line) {
  // Split by tab first, fallback to whitespace
  const columns = line.includes("\t")
    ? line.split("\t").map((c) => c.trim())
    : line.split(/\s+/).map((c) => c.trim());

  // Need at least 8 columns
  if (columns.length < 8) return null;

  // First column must be a number (skip header rows like "Rates GX GY ...")
  const rate = parseFloat(columns[0]);
  if (isNaN(rate)) return null;

  const gyroX    = parseFloat(columns[1]);
  const gyroY    = parseFloat(columns[2]);
  const gyroZ    = parseFloat(columns[3]);
  const accX     = parseFloat(columns[4]);
  const accY     = parseFloat(columns[5]);
  const accZ     = parseFloat(columns[6]);
  const temp     = parseFloat(columns[7]);                                         // GT
  const accTemp  = columns[8]  !== undefined ? parseFloat(columns[8])  : null;    // AT
  const errCount = columns[9]  !== undefined ? parseFloat(columns[9])  : null;    // ERR_CNT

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


// ─── PARSE TXT FILES (tab/space separated) ────────────────────
// Used for .txt and .tsv files
// Each line = one row, header row auto-skipped
function parseTxtText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const readings = [];

  for (const line of lines) {
    const reading = parseLineToReading(line);
    if (reading) readings.push(reading);
  }

  if (readings.length === 0) {
    throw new Error(
      "No valid data rows found in the TXT file. " +
      "Make sure the first column has numbers (Rate values) and there are at least 8 columns."
    );
  }

  readings.sort((a, b) => a.rate - b.rate);
  return readings;
}


// ─── PARSE PDF/DOCX TEXT ──────────────────────────────────────
// For PDF and DOCX: the text extraction may not preserve perfect columns.
// Strategy: use regex to find ALL numbers on each line.
// If a line has 8+ numbers and the first one is a plausible rate value → it's a data row.
// This handles PDF tables where spacing gets collapsed.
function parsePdfDocxText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const readings  = [];
  const seenRates = new Set();

  for (const line of lines) {
    // First try column-based parsing (works if tabs are preserved)
    const colReading = parseLineToReading(line);
    if (colReading && !seenRates.has(colReading.rate)) {
      seenRates.add(colReading.rate);
      readings.push(colReading);
      continue;
    }

    // Fallback: extract all numbers from the line using regex
    // Handles: -90  2.40  5.45  9.87  etc.
    const nums = line.match(/-?\d+\.?\d*/g);
    if (!nums || nums.length < 8) continue;

    const parsed = nums.map(Number);
    const rate   = parsed[0];

    // Skip if rate is not a finite number or already seen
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

  if (readings.length === 0) {
    throw new Error(
      "No valid data rows found in the file. " +
      "For PDF/DOCX: make sure the file is text-based (not a scanned image) " +
      "and the table has Rate values in the first column."
    );
  }

  readings.sort((a, b) => a.rate - b.rate);
  return readings;
}


// ─── UPLOAD ENDPOINT ──────────────────────────────────────────
// POST /api/upload/ins/:id/set/:setName
//
// URL params:
//   :id      — MongoDB _id of the INS document
//   :setName — which set to update, e.g. "Set1", "Set2"
//
// Form body (multipart/form-data):
//   file — the uploaded file (field name must be "file")
//
router.post(
  "/ins/:id/set/:setName",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded. Please select a file." });
      }

      const { id, setName } = req.params;
      const mimetype = req.file.mimetype || "";
      const filename  = (req.file.originalname || "").toLowerCase();

      // ── Step 1: Extract text and choose the right parser ──
      let parsedReadings;

      if (mimetype === "application/pdf" || filename.endsWith(".pdf")) {
        // PDF: use pdf-parse to get text, then parse with PDF/DOCX parser
        const pdfData = await pdfParse(req.file.buffer);
        const text    = pdfData.text;

        if (!text || text.trim().length === 0) {
          return res.status(400).json({
            message: "Could not read text from the PDF. Make sure it is not a scanned/image PDF."
          });
        }

        try {
          parsedReadings = parsePdfDocxText(text);
        } catch (err) {
          return res.status(422).json({ message: err.message });
        }

      } else if (
        mimetype.includes("wordprocessingml") ||
        mimetype === "application/msword"     ||
        filename.endsWith(".docx")            ||
        filename.endsWith(".doc")
      ) {
        // DOCX: use mammoth to extract raw text, then parse with PDF/DOCX parser
        const result = await mammoth.extractRawText({ buffer: req.file.buffer });
        const text   = result.value;

        if (!text || text.trim().length === 0) {
          return res.status(400).json({ message: "Could not read text from the DOCX file." });
        }

        try {
          parsedReadings = parsePdfDocxText(text);
        } catch (err) {
          return res.status(422).json({ message: err.message });
        }

      } else {
        // TXT / TSV: read buffer as UTF-8 string, use TXT parser
        const text = req.file.buffer.toString("utf-8");

        if (!text || text.trim().length === 0) {
          return res.status(400).json({ message: "The TXT file appears to be empty." });
        }

        try {
          parsedReadings = parseTxtText(text);
        } catch (err) {
          return res.status(422).json({ message: err.message });
        }
      }

      // ── Step 2: Find the INS document ─────────────────────
      const ins = await INS.findById(id);
      if (!ins) {
        return res.status(404).json({ message: "INS not found" });
      }

      // ── Step 3: Find the target set ───────────────────────
      const setIndex = ins.sets.findIndex((s) => s.setName === setName);
      if (setIndex === -1) {
        return res.status(404).json({ message: setName + " not found in this INS" });
      }

      // ── Step 4: Save parsed readings ──────────────────────
      ins.sets[setIndex].readings = parsedReadings;
      ins.markModified("sets");
      await ins.save();

      res.json({
        message:  "Imported " + parsedReadings.length + " rows into " + setName + ".",
        readings: parsedReadings,
        setName,
        rowCount: parsedReadings.length
      });

    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);


module.exports = router;