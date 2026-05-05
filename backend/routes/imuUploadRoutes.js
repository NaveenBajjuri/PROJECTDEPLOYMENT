// routes/imuUploadRoutes.js
// Handles IMU file uploads — multiple files → one set per file
// Columns: TestPoint | AccelX | AccelY | AccelZ | GyroX | GyroY | GyroZ | MagX | MagY | MagZ | ERR_CNT

const express        = require("express");
const router         = express.Router();
const multer         = require("multer");
const mammoth        = require("mammoth");
const pdfParse       = require("pdf-parse");
const IMU            = require("../models/IMU");
const authMiddleware = require("../middleware/authMiddleware");
const { buildEmptyReadings } = require("../controllers/imuController");

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const ext = (file.originalname || "").toLowerCase().split(".").pop();
    if (["pdf","docx","doc","txt","tsv"].includes(ext)) cb(null, true);
    else cb(new Error("Only PDF, DOCX, TXT or TSV accepted"), false);
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

function parseLineToReading(line) {
  const cols = line.includes("\t")
    ? line.split("\t").map((c) => c.trim())
    : line.split(/\s+/).map((c) => c.trim());
  if (cols.length < 4) return null;
  const testPoint = parseFloat(cols[0]);
  if (isNaN(testPoint)) return null;
  const num = (v) => (v !== undefined && !isNaN(parseFloat(v)) ? parseFloat(v) : null);
  return {
    testPoint,
    accelX:   num(cols[1]),
    accelY:   num(cols[2]),
    accelZ:   num(cols[3]),
    gyroX:    num(cols[4]),
    gyroY:    num(cols[5]),
    gyroZ:    num(cols[6]),
    magX:     num(cols[7]),
    magY:     num(cols[8]),
    magZ:     num(cols[9]),
    errCount: num(cols[10])
  };
}

function parseText(text, dedup = false) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const readings = [];
  const seen = new Set();
  for (const line of lines) {
    const r = parseLineToReading(line);
    if (r) {
      if (dedup && seen.has(r.testPoint)) continue;
      seen.add(r.testPoint);
      readings.push(r);
    }
  }
  if (readings.length === 0) throw new Error("No valid data rows found.");
  readings.sort((a, b) => a.testPoint - b.testPoint);
  return readings;
}

async function extractReadings(file) {
  const ext = (file.originalname || "").toLowerCase().split(".").pop();
  if (ext === "txt" || ext === "tsv") {
    const text = file.buffer.toString("utf8");
    return parseText(text, false);
  }
  if (ext === "pdf") {
    const data = await pdfParse(file.buffer);
    return parseText(data.text, true);
  }
  if (ext === "docx" || ext === "doc") {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return parseText(result.value, true);
  }
  throw new Error(`Unsupported file type: .${ext}`);
}

// POST /api/imu-upload/imu/:id/folder
router.post("/imu/:id/folder", authMiddleware, upload.array("files", 50), async (req, res) => {
  try {
    const imu = await IMU.findById(req.params.id);
    if (!imu) return res.status(404).json({ message: "IMU not found" });

    const files = (req.files || []).sort((a, b) =>
      a.originalname.localeCompare(b.originalname)
    );
    if (!files.length) return res.status(400).json({ message: "No files uploaded" });

    const results = [];
    const errors  = [];

    for (let i = 0; i < files.length; i++) {
      const file    = files[i];
      const setName = `Set${i + 1}`;
      try {
        const readings = await extractReadings(file);
        const setIndex = imu.sets.findIndex((s) => s.setName === setName);
        if (setIndex >= 0) {
          imu.sets[setIndex].readings = readings;
        } else {
          imu.sets.push({ setName, readings });
        }
        results.push({ set: setName, rows: readings.length, file: file.originalname });
      } catch (err) {
        errors.push(`${file.originalname}: ${err.message}`);
      }
    }

    imu.markModified("sets");
    await imu.save();
    res.json({ message: "Upload complete", results, errors, imu });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
