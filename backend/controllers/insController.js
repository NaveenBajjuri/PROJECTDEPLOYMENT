// ============================================================
// controllers/insController.js — INS HTTP HANDLERS
// ============================================================

const insService = require("../services/insService");
const uploadService = require("../services/uploadService");
const fileParserService = require("../services/fileParserService");
const storageService = require("../services/storageService");
const { ML_SERVICE_URL } = require("../config/env");

// ─── Strip full URL → relative path (uploads/...) ─────────────
// Files are stored as full URLs (e.g. http://host/uploads/ins/SN/set/gx.txt)
// but storageService.getAbsolutePath expects relative paths (uploads/ins/...)
// This strips the URL prefix so both formats work.
const toRelPath = (storedPath) => {
  if (!storedPath) return storedPath;
  // If it looks like a URL, extract the path part starting from "uploads/"
  if (storedPath.startsWith("http://") || storedPath.startsWith("https://")) {
    const url = new URL(storedPath);
    const pathname = url.pathname; // e.g. /uploads/ins/SN-11/set1/gx.txt
    // Remove leading slash and return from "uploads/" onward
    const idx = pathname.indexOf("uploads/");
    if (idx !== -1) return pathname.slice(idx);
    return pathname.replace(/^\//, "");
  }
  return storedPath;
};

// Wrap getAbsolutePath to handle URL-stored paths
const resolveFilePath = (storedPath) => storageService.getAbsolutePath(toRelPath(storedPath));

// POST /api/ins/create
exports.createINS = async (req, res, next) => {
  try {
    const ins = await insService.createINS(req.body, req.user.id);
    res.status(201).json(ins);
  } catch (err) {
    next(err);
  }
};

// GET /api/ins/all
exports.getAllINS = async (req, res, next) => {
  try {
    res.json(await insService.getAllINS());
  } catch (err) {
    next(err);
  }
};

// GET /api/ins/:id
exports.getINSById = async (req, res, next) => {
  try {
    res.json(await insService.getINSById(req.params.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/ins/:id/scenario
exports.updateScenario = async (req, res, next) => {
  try {
    const ins = await insService.updateScenario(req.params.id, req.body.scenario);
    res.json({ message: "Scenario updated", ins });
  } catch (err) {
    next(err);
  }
};

// POST /api/ins/:id/addset
exports.addSet = async (req, res, next) => {
  try {
    const ins = await insService.addSet(req.params.id);
    const addedSet = ins.sets[ins.sets.length - 1];
    res.json({ message: `${addedSet.setName} added`, ins });
  } catch (err) {
    next(err);
  }
};

// PUT /api/ins/:id/data  (manual row entry)
exports.updateData = async (req, res, next) => {
  try {
    const { setName, readings } = req.body;
    const ins = await insService.updateSetReadings(req.params.id, setName, readings);
    res.json({ message: "Data saved successfully", ins });
  } catch (err) {
    next(err);
  }
};

// POST /api/ins/:id/saveset  (manual set save)
exports.saveSet = async (req, res, next) => {
  try {
    const { setName, readings } = req.body;
    if (!setName || !Array.isArray(readings))
      return res.status(400).json({ message: "setName and readings are required" });
    const ins = await insService.saveSet(req.params.id, setName, readings);
    res.json({ message: `Set "${setName}" saved successfully`, ins });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/ins/:id
exports.deleteINS = async (req, res, next) => {
  try {
    await insService.deleteINS(req.params.id);
    res.json({ message: "INS deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// ─── COMPUTE (on-demand parse from stored axis files) ─────────

// POST /api/ins/:id/set/:setName/compute
exports.computeSet = async (req, res, next) => {
  try {
    const { id, setName } = req.params;

    // Allow readings passed directly in body
    let readings =
      req.body?.readings && Array.isArray(req.body.readings) ? req.body.readings : null;

    if (!readings) {
      const ins = await insService.getINSById(id);
      const set = ins.sets.find((s) => s.setName.toLowerCase() === setName.toLowerCase());
      if (!set) return res.status(404).json({ message: `Set ${setName} not found` });

      // Per-axis files map: { "gx.txt": "uploads/ins/..." }
      // files is a plain object: { "gx.txt": "uploads/ins/..." }
      const filesObj = set.files || {};
      const filesMap = new Map(Object.entries(filesObj));

      if (filesMap.size > 0) {
        const pathMod = require("path");
        const hasAxisFiles = [...filesMap.keys()].some((fn) => {
          const base = pathMod.basename(fn, pathMod.extname(fn)).toLowerCase();
          return ["gx","gy","gz","ax","ay","az","gyrox","gyroy","gyroz",
                  "accelx","accely","accelz","accx","accy","accz"].includes(base);
        });
        if (hasAxisFiles) {
          try {
            readings = await fileParserService.parseINSSetFromPaths(filesMap, resolveFilePath);
          } catch (parseErr) {
            return res.status(422).json({ message: `Parse failed: ${parseErr.message}` });
          }
        } else {
          // Combined file — try each file with the combined parser
          for (const [, filePath] of filesMap) {
            try {
              readings = await fileParserService.parseINSFromPath(resolveFilePath(filePath));
              if (readings?.length) break;
            } catch (_) {}
          }
          if (!readings?.length) {
            return res.status(422).json({ message: "Could not parse any data from uploaded files." });
          }
        }
      } else if (set.filePath && storageService.fileExists(toRelPath(set.filePath))) {
        // Fallback: single combined file stored in filePath field
        readings = await fileParserService.parseINSFromPath(resolveFilePath(set.filePath));
      } else if (set.readings?.some(r => r.gyroX !== null || r.gyroY !== null || r.accX !== null)) {
        // Fallback: real manually-entered readings (not empty scaffold)
        readings = set.readings;
      } else {
        return res.status(422).json({ message: "No data in this set — upload axis files first." });
      }
    }

    if (!readings?.length)
      return res.status(422).json({ message: "No readings found for computation." });

    // Persist parsed readings to DB so calibration page (and future requests) can use cached path
    try {
      const INS = require("../models/INS");
      const insDoc = await INS.findById(id);
      if (insDoc) {
        const si = insDoc.sets.findIndex(
          (s) => s.setName.toLowerCase() === setName.toLowerCase()
        );
        const existingHasData = insDoc.sets[si]?.readings?.some(
          (r) => r.gyroX !== null || r.gyroY !== null || r.gyroZ !== null ||
                 r.accX  !== null || r.accY  !== null || r.accZ  !== null
        );
        if (si !== -1 && !existingHasData) {
          insDoc.sets[si].readings = readings;
          insDoc.markModified("sets");
          await insDoc.save();
        }
      }
    } catch (_) {}

    const mlRes = await fetch(`${ML_SERVICE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readings }),
    });

    if (!mlRes.ok) {
      return res.status(502).json({ message: `ML service error: ${await mlRes.text()}` });
    }
    res.json(await mlRes.json());
  } catch (err) {
    next(err);
  }
};

// POST /api/ins/:id/compute-all
exports.computeAll = async (req, res, next) => {
  try {
    const ins = await insService.getINSById(req.params.id);
    const results = [];

    for (const set of ins.sets) {
      let readings = null;

      const filesMap = new Map(Object.entries(set.files || {}));

      try {
        if (filesMap.size > 0) {
          readings = await fileParserService.parseINSSetFromPaths(filesMap, resolveFilePath);
        } else if (set.filePath && storageService.fileExists(toRelPath(set.filePath))) {
          readings = await fileParserService.parseINSFromPath(resolveFilePath(set.filePath));
        } else if (set.readings?.length) {
          readings = set.readings;
        }
      } catch (parseErr) {
        results.push({ setName: set.setName, error: `Parse failed: ${parseErr.message}` });
        continue;
      }

      if (!readings?.length) {
        results.push({ setName: set.setName, skipped: true, reason: "No data" });
        continue;
      }

      try {
        const mlRes = await fetch(`${ML_SERVICE_URL}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ readings }),
        });
        results.push(
          mlRes.ok
            ? { setName: set.setName, ...(await mlRes.json()) }
            : { setName: set.setName, error: await mlRes.text() }
        );
      } catch (err) {
        results.push({ setName: set.setName, error: err.message });
      }
    }

    res.json({ results });
  } catch (err) {
    next(err);
  }
};

// ─── UPLOAD HANDLERS ─────────────────────────────────────────

// POST /api/upload/ins/:id/set/:setName/folder
// Receives all axis files for ONE set (gx.txt, gy.txt, gz.txt, ax.txt, ay.txt, az.txt)
exports.uploadSetFiles = async (req, res, next) => {
  try {
    if (!req.files?.length) return res.status(400).json({ message: "No files uploaded." });

    const { id, setName } = req.params;

    // Build base URL:
    // 1. Use X-Forwarded-Host from nginx (set by nginx $http_host — includes :3000)
    // 2. Fall back to FRONTEND_URL env var (always correct in Docker)
    // 3. Last resort: reconstruct from req headers
    const forwardedHost = req.get("X-Forwarded-Host");
    const proto = req.get("X-Forwarded-Proto") || req.protocol;
    const baseUrl = forwardedHost
      ? `${proto}://${forwardedHost}`
      : process.env.FRONTEND_URL || `${proto}://${req.get("host")}`;

    // Quick validation — try parsing all axis files together
    let mergedRowCount = 0;
    try {
      const merged = await fileParserService.parseINSSetFiles(req.files);
      mergedRowCount = merged.length;
    } catch (parseErr) {
      return res.status(422).json({ message: `Validation failed: ${parseErr.message}` });
    }

    const { ins, results, errors, skipped } = await uploadService.saveINSSetFiles(
      id,
      setName,
      req.files,
      baseUrl
    );

    res.json({
      message: `Set "${setName}" uploaded: ${results.length} axis files saved, ${errors.length} failed.`,
      setName,
      axesSaved: results,
      failed: errors,
      skipped,
      mergedRowCount,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/upload/ins/:id/set/:setName  (single combined file)
exports.uploadSingleFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded." });
    const { id, setName } = req.params;

    let rowCount = 0;
    try {
      const parsed = await fileParserService.parseINSFile(req.file);
      rowCount = parsed.length;
    } catch (parseErr) {
      return res.status(422).json({ message: parseErr.message });
    }

    const forwardedHost = req.get("X-Forwarded-Host");
    const proto = req.get("X-Forwarded-Proto") || req.protocol;
    const baseUrl = forwardedHost ? `${proto}://${forwardedHost}` : `${proto}://${req.get("host")}`;
    const { ins, filePath, fileName } = await uploadService.saveINSSingleFile(
      id,
      setName,
      req.file,
      baseUrl
    );
    res.json({
      message: `File saved. ${rowCount} rows detected.`,
      filePath,
      fileName,
      setName,
      rowCount,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/upload/ins/:id/folder  (multiple single files, one per set)
exports.uploadFolderFiles = async (req, res, next) => {
  try {
    if (!req.files?.length) return res.status(400).json({ message: "No files uploaded." });
    const forwardedHost = req.get("X-Forwarded-Host");
    const proto = req.get("X-Forwarded-Proto") || req.protocol;
    const baseUrl = forwardedHost ? `${proto}://${forwardedHost}` : `${proto}://${req.get("host")}`;
    const { ins, results, errors } = await uploadService.saveINSFolderFiles(
      req.params.id,
      req.files,
      baseUrl
    );
    res.json({
      message: `Upload complete: ${results.length} saved, ${errors.length} failed.`,
      imported: results,
      failed: errors,
    });
  } catch (err) {
    next(err);
  }
};
// ─── SAVE CALIBRATION (history + output data) ──────────────────
// POST /api/ins/:id/save-calibration
// Body: { outputData: [...], note?: string }
// POST /:id/save-output — saves ONLY bias + matrices, does NOT add history entry
exports.saveOutput = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { outputData = [] } = req.body;

    if (!outputData || outputData.length === 0)
      return res.status(400).json({ message: "No output data provided." });

    const ins = await insService.getINSById(id);
    if (!ins) return res.status(404).json({ message: "INS not found" });

    // Enforce diagonal = 1 on any 3x3 misalignment matrix
    const enforceDiagonal = (matrix) => {
      if (!Array.isArray(matrix) || matrix.length !== 3) return matrix;
      return matrix.map((row, i) =>
        Array.isArray(row) ? row.map((val, j) => (i === j ? 1 : val)) : row
      );
    };

    // Overwrite savedOutputData with latest computed values ONLY
    ins.savedOutputData = outputData.map((o) => ({
      setName: o.setName,
      gyroBias: o.gyroBias || null,
      accBias: o.accBias || null,
      gyroMisalignment: enforceDiagonal(o.gyroMisalignment) || null,
      accMisalignment: enforceDiagonal(o.accMisalignment) || null,
      method: o.method || "",
      trainingLoss: o.trainingLoss ?? null,
      epochsTrained: o.epochsTrained ?? null,
      usedTemperature: o.usedTemperature || false,
      savedAt: new Date(),
    }));

    await ins.save();

    res.json({
      message: "Output data saved successfully.",
      setCount: ins.savedOutputData.length,
    });
  } catch (err) {
    next(err);
  }
};

// POST /:id/save-calibration — saves ONLY who calibrated and when (history entry), NO output data
exports.saveCalibration = async (req, res, next) => {
  try {
    const { id } = req.params;

    const ins = await insService.getINSById(id);
    if (!ins) return res.status(404).json({ message: "INS not found" });

    // Get calibrating user's display name
    const User = require("../models/User");
    const user = await User.findById(req.user.id).lean();
    const displayName = (user && (user.fullName || user.username)) || "Unknown";

    // Push new calibration history entry ONLY
    ins.calibrationHistory.push({
      calibratedBy: req.user.id,
      calibratedByName: displayName,
      calibratedAt: new Date(),
    });

    await ins.save();

    res.json({
      message: `Calibration logged by ${displayName}`,
      calibratedByName: displayName,
      calibratedAt: new Date(),
      historyCount: ins.calibrationHistory.length,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/ins/:id/set/:setName/readings
// Returns parsed readings array for a set — used by CalibrationPage for graphing.
exports.getSetReadings = async (req, res, next) => {
  try {
    const { id, setName } = req.params;
    // Use raw mongoose model to allow saving parsed readings back to DB
    const INS = require("../models/INS");
    const insDoc = await INS.findById(id);
    if (!insDoc) return res.status(404).json({ message: "INS not found" });

    // Case-insensitive lookup so "set1" matches a DB entry named "Set1"
    const setIndex = insDoc.sets.findIndex(
      (s) => s.setName.toLowerCase() === setName.toLowerCase()
    );
    if (setIndex === -1)
      return res.status(404).json({ message: `Set "${setName}" not found` });

    const set = insDoc.sets[setIndex];
    let readings = null;
    let parsedFromDisk = false;

    // Priority 1: readings already cached in DB (fastest path)
    // Must have at least one row with real sensor data (not just empty scaffolding from addSet/buildEmptyReadings)
    const hasRealData = set.readings && set.readings.length > 0 &&
      set.readings.some((r) =>
        r.gyroX !== null || r.gyroY !== null || r.gyroZ !== null ||
        r.accX  !== null || r.accY  !== null || r.accZ  !== null
      );
    if (hasRealData) {
      readings = set.readings;
    }

    // Priority 2: parse from files stored in set.files map
    if (!readings) {
      const filesMap = new Map(Object.entries(set.files || {}));
      if (filesMap.size > 0) {
        // Check if any files are axis-specific (gx, gy, gz, ax, ay, az)
        const path = require("path");
        const hasAxisFiles = [...filesMap.keys()].some((filename) => {
          const base = path.basename(filename, path.extname(filename)).toLowerCase();
          return ["gx","gy","gz","ax","ay","az","gyrox","gyroy","gyroz",
                  "accelx","accely","accelz","accx","accy","accz"].includes(base);
        });

        if (hasAxisFiles) {
          // Multiple axis files — merge them
          try {
            const parsed = await fileParserService.parseINSSetFromPaths(filesMap, resolveFilePath);
            if (parsed && parsed.length > 0 && parsed.some(
              (r) => r.gyroX !== null || r.gyroY !== null || r.gyroZ !== null ||
                     r.accX  !== null || r.accY  !== null || r.accZ  !== null
            )) {
              readings = parsed;
              parsedFromDisk = true;
            }
          } catch (_) {}
        } else {
          // Combined file (e.g. data.txt with all columns) — try each file with combined parser
          for (const [, filePath] of filesMap) {
            try {
              const absPath = resolveFilePath(filePath);
              const parsed = await fileParserService.parseINSFromPath(absPath);
              if (parsed && parsed.length > 0 && parsed.some(
                (r) => r.gyroX !== null || r.gyroY !== null || r.gyroZ !== null ||
                       r.accX  !== null || r.accY  !== null || r.accZ  !== null
              )) {
                readings = parsed;
                parsedFromDisk = true;
                break;
              }
            } catch (_) {}
          }
        }
      }
    }

    // Priority 3: single combined file stored in set.filePath (legacy path)
    if (!readings && set.filePath && storageService.fileExists(toRelPath(set.filePath))) {
      try {
        const parsed = await fileParserService.parseINSFromPath(resolveFilePath(set.filePath));
        if (parsed && parsed.length > 0 && parsed.some(
          (r) => r.gyroX !== null || r.gyroY !== null || r.gyroZ !== null ||
                 r.accX  !== null || r.accY  !== null || r.accZ  !== null
        )) {
          readings = parsed;
          parsedFromDisk = true;
        }
      } catch (_) {}
    }

    if (!readings || readings.length === 0) {
      return res.json({ setName: set.setName, readings: [], count: 0, empty: true });
    }

    // Persist parsed readings back to DB so future requests use cached path
    if (parsedFromDisk) {
      try {
        insDoc.sets[setIndex].readings = readings;
        insDoc.markModified("sets");
        await insDoc.save();
      } catch (_) {
        // Non-fatal — still return the readings even if cache write fails
      }
    }

    res.json({ setName: set.setName, readings, count: readings.length });
  } catch (err) {
    next(err);
  }
};
