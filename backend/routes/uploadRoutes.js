// ============================================================
// routes/uploadRoutes.js — INS FILE UPLOAD ROUTES
// ============================================================
// POST /api/upload/ins/:id/set/:setName/folder  → 6 axis files for one set
// POST /api/upload/ins/:id/set/:setName         → single combined file
// POST /api/upload/ins/:id/folder               → multiple files, one per set
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const insController = require("../controllers/insController");
const createUpload = require("../utils/uploadMiddleware");

const upload = createUpload();

// Upload all axis files for ONE specific set (gx.txt, gy.txt, gz.txt, ax.txt, ay.txt, az.txt)
router.post(
  "/ins/:id/set/:setName/folder",
  authMiddleware,
  upload.array("files", 20),
  insController.uploadSetFiles
);

// Single combined file into one set
router.post(
  "/ins/:id/set/:setName",
  authMiddleware,
  upload.single("file"),
  insController.uploadSingleFile
);

// Multiple files, one per set (batch folder upload)
router.post(
  "/ins/:id/folder",
  authMiddleware,
  upload.array("files", 50),
  insController.uploadFolderFiles
);

module.exports = router;
