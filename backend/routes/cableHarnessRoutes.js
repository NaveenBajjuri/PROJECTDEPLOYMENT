// ============================================================
// routes/cableHarnessRoutes.js — CABLE HARNESS ENDPOINT DEFINITIONS
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const cableHarnessController = require("../controllers/cableHarnessController");
const validate = require("../validations/validate");
const schemas = require("../validations/schemas");

router.post(
  "/create",
  authMiddleware,
  validate(schemas.createCableHarnessSchema),
  cableHarnessController.createCableHarness
);
router.get("/all", authMiddleware, cableHarnessController.getAllCableHarness);
router.get("/:id", authMiddleware, cableHarnessController.getCableHarnessById);
router.delete("/:id", authMiddleware, cableHarnessController.deleteCableHarness);

module.exports = router;
