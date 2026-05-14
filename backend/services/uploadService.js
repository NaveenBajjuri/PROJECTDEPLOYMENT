// ============================================================
// services/uploadService.js — UPLOAD ORCHESTRATION
// ============================================================
// Handles INS axis-file uploads. Each calibration SET is uploaded
// as a folder of 6 axis files: gx.txt gy.txt gz.txt ax.txt ay.txt az.txt
//
// Filesystem layout:
//   uploads/ins/<serialNumber>/set1/gx.txt
//   uploads/ins/<serialNumber>/set1/gy.txt  ... etc.
//
// MongoDB stores:
//   sets[0].files = { "gx.txt": "uploads/ins/INS001/set1/gx.txt", ... }
//   sets[0].readings = []   ← always empty, data lives on disk
// ============================================================

const path = require("path");
const storageService = require("./storageService");
const { detectAxis } = require("./fileParserService");
const INS = require("../models/INS");
const fileParserService = require("./fileParserService");

// ─── Path builder ─────────────────────────────────────────────
const buildDestPath = (deviceType, serialNumber, setName, originalName) => {
  const setFolder = setName.toLowerCase().replace(/\s+/g, "_");
  const snFolder = serialNumber.replace(/[^a-zA-Z0-9_\-]/g, "_");
  return path.join(deviceType, snFolder, setFolder, originalName).replace(/\\/g, "/");
};

// ─── Validate that uploaded files are axis files ──────────────
const validateAxisFiles = (multerFiles) => {
  const validExts = ["txt", "tsv", "pdf", "docx", "doc"];
  const valid = multerFiles.filter((f) =>
    validExts.includes((f.originalname || "").toLowerCase().split(".").pop())
  );

  if (!valid.length) {
    const err = new Error(
      "No valid files found. Expected txt/tsv files like gx.txt, gy.txt, gz.txt, ax.txt, ay.txt, az.txt"
    );
    err.status = 400;
    throw err;
  }

  // Warn about unrecognised axis files but don't block upload
  const recognised = valid.filter((f) => detectAxis(f.originalname) !== null);
  const unrecognised = valid.filter((f) => detectAxis(f.originalname) === null);

  return { recognised, unrecognised };
};

// ─── Save a SET of axis files (all 6 files → one set folder) ──
//
// This is the KEY change: all files in one request go to ONE set,
// not one file per set as before.
//
// Called for: POST /api/upload/ins/:id/set/:setName/folder
//
const saveINSSetFiles = async (insId, setName, multerFiles, baseUrl = "") => {
  const ins = await INS.findById(insId);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }

  // Find or create the set
  // Case-insensitive match so folder name "set1" matches DB name "Set1"
  let setIndex = ins.sets.findIndex((s) => s.setName.toLowerCase() === setName.toLowerCase());
  if (setIndex === -1) {
    ins.sets.push({ setName, files: {}, readings: [] });
    setIndex = ins.sets.length - 1;
  }

  const { recognised, unrecognised } = validateAxisFiles(multerFiles);

  // Initialise files map — force to plain object, never array
  const existingFiles = ins.sets[setIndex].files;
  if (!existingFiles || Array.isArray(existingFiles) || typeof existingFiles !== "object") {
    ins.sets[setIndex].files = {};
  }

  const results = [];
  const errors = [];
  const skipped = [];

  // Save each axis file into the set folder
  for (const file of recognised) {
    try {
      const destPath = buildDestPath("ins", ins.serialNumber, setName, file.originalname);
      const storedPath = await storageService.saveFile(file.buffer, destPath);
      // Store full URL if baseUrl provided, else store relative path
      const fileUrl = baseUrl ? `${baseUrl}/${storedPath}` : storedPath;
      ins.sets[setIndex].files[file.originalname] = fileUrl;
      results.push({
        fileName: file.originalname,
        axisField: detectAxis(file.originalname),
        filePath: fileUrl,
      });
    } catch (err) {
      errors.push({ fileName: file.originalname, error: err.message });
    }
  }

  // Track unrecognised files
  for (const file of unrecognised) {
    skipped.push({ fileName: file.originalname, reason: "Could not detect axis from filename" });
  }

  ins.sets[setIndex].uploadedAt = new Date();

  // Immediately parse and cache readings into DB so calibration page always has data
  try {
    const savedFiles = ins.sets[setIndex].files || {};
    const filesMap = new Map(Object.entries(savedFiles));
    if (filesMap.size > 0) {
      const resolveForParse = (storedPath) => {
        // storedPath may be a relative path like uploads/ins/.../gx.txt
        return storageService.getAbsolutePath(
          storedPath.startsWith("http") ? (() => {
            try { const u = new URL(storedPath); const idx = u.pathname.indexOf("uploads/"); return idx !== -1 ? u.pathname.slice(idx) : u.pathname.replace(/^\//, ""); } catch(_) { return storedPath; }
          })() : storedPath
        );
      };
      const parsed = await fileParserService.parseINSSetFromPaths(filesMap, resolveForParse);
      ins.sets[setIndex].readings = parsed && parsed.length > 0 ? parsed : [];
    } else {
      ins.sets[setIndex].readings = [];
    }
  } catch (_) {
    ins.sets[setIndex].readings = []; // parse failed — will retry on getSetReadings
  }

  ins.markModified("sets");
  await ins.save();

  return { ins, setName, results, errors, skipped };
};

// ─── Old folder upload — ONE FILE → ONE SET (kept for compat) ─
// Used when uploading multiple sets at once (one file per set).
// Your new workflow uses saveINSSetFiles instead.
const saveFolderFiles = async (doc, deviceType, multerFiles, baseUrl = "") => {
  const validExts = ["pdf", "docx", "doc", "txt", "tsv"];
  const sorted = [...multerFiles]
    .filter((f) => validExts.includes((f.originalname || "").toLowerCase().split(".").pop()))
    .sort((a, b) => a.originalname.localeCompare(b.originalname));

  if (!sorted.length) {
    const err = new Error("No valid data files found (PDF, DOCX, TXT, TSV).");
    err.status = 400;
    throw err;
  }

  // Auto-expand sets to hold all uploaded files (one file = one set)
  while (doc.sets.length < sorted.length) {
    doc.sets.push({ setName: `Set${doc.sets.length + 1}`, files: {}, readings: [] });
  }

  const results = [];
  const errors = [];

  for (let i = 0; i < sorted.length; i++) {
    const file = sorted[i];
    const setName = doc.sets[i].setName;
    try {
      const destPath = buildDestPath(deviceType, doc.serialNumber, setName, file.originalname);
      const storedPath = await storageService.saveFile(file.buffer, destPath);
      if (
        !doc.sets[i].files ||
        Array.isArray(doc.sets[i].files) ||
        typeof doc.sets[i].files !== "object"
      ) {
        doc.sets[i].files = {};
      }
      const fileUrl = baseUrl ? `${baseUrl}/${storedPath}` : storedPath;
      doc.sets[i].files[file.originalname] = fileUrl;
      doc.sets[i].uploadedAt = new Date();

      // Parse and cache readings immediately so calibration page always has data
      try {
        const absPath = storageService.getAbsolutePath(storedPath);
        const parsed = await fileParserService.parseINSFromPath(absPath);
        doc.sets[i].readings = (parsed && parsed.length > 0) ? parsed : [];
      } catch (_) {
        doc.sets[i].readings = [];
      }

      results.push({ fileName: file.originalname, setName, filePath: fileUrl });
    } catch (err) {
      errors.push({ fileName: file.originalname, setName, error: err.message });
    }
  }

  doc.markModified("sets");
  await doc.save();
  return { results, errors };
};

// ─── Single-file upload (one combined file → one set) ─────────
const saveINSSingleFile = async (insId, setName, multerFile, baseUrl = "") => {
  const ins = await INS.findById(insId);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  const setIndex = ins.sets.findIndex((s) => s.setName === setName);
  if (setIndex === -1) {
    const e = new Error(`${setName} not found`);
    e.status = 404;
    throw e;
  }

  const destPath = buildDestPath("ins", ins.serialNumber, setName, multerFile.originalname);
  const storedPath = await storageService.saveFile(multerFile.buffer, destPath);
  const fileUrl = baseUrl ? `${baseUrl}/${storedPath}` : storedPath;

  if (
    !ins.sets[setIndex].files ||
    Array.isArray(ins.sets[setIndex].files) ||
    typeof ins.sets[setIndex].files !== "object"
  ) {
    ins.sets[setIndex].files = {};
  }
  ins.sets[setIndex].files[multerFile.originalname] = fileUrl;
  ins.sets[setIndex].filePath = fileUrl;
  ins.sets[setIndex].fileName = multerFile.originalname;
  ins.sets[setIndex].uploadedAt = new Date();
  ins.sets[setIndex].readings = []; // always empty — data lives on disk

  ins.markModified("sets");
  await ins.save();
  return { ins, filePath: fileUrl, setName, fileName: multerFile.originalname };
};

// Old folder upload for INS — one file per set (used by uploadFolderFiles route)
const saveINSFolderFiles = async (insId, multerFiles, baseUrl = "") => {
  const ins = await INS.findById(insId);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  const { results, errors } = await saveFolderFiles(ins, "ins", multerFiles, baseUrl);
  return { ins, results, errors };
};

// ─── File cleanup on device deletion ─────────────────────────
const deleteDeviceFiles = async (doc) => {
  for (const set of doc.sets || []) {
    const filesMap = new Map(Object.entries(set.files || {}));
    for (const relPath of filesMap.values()) {
      await storageService.deleteFile(relPath).catch(() => {});
    }
    if (set.filePath) {
      await storageService.deleteFile(set.filePath).catch(() => {});
    }
  }
};

module.exports = {
  saveINSSetFiles, // ← NEW: your format (6 axis files → 1 set)
  saveINSSingleFile,
  saveINSFolderFiles,
  deleteDeviceFiles,
};
