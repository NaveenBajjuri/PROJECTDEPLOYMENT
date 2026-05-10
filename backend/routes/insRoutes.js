// ============================================================
// routes/insRoutes.js — INS ENDPOINT DEFINITIONS
// Validation middleware applied per-route for request safety
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const insController = require("../controllers/insController");
const validate = require("../validations/validate");
const schemas = require("../validations/schemas");

router.post("/create", authMiddleware, validate(schemas.createINSSchema), insController.createINS);
router.get("/all", authMiddleware, insController.getAllINS);
router.get("/:id", authMiddleware, insController.getINSById);
router.put(
  "/:id/scenario",
  authMiddleware,
  validate(schemas.updateScenarioSchema),
  insController.updateScenario
);
router.post("/:id/addset", authMiddleware, insController.addSet);
router.put(
  "/:id/data",
  authMiddleware,
  validate(schemas.updateDataSchema),
  insController.updateData
);
router.post("/:id/saveset", authMiddleware, validate(schemas.saveSetSchema), insController.saveSet);
router.delete("/:id", authMiddleware, insController.deleteINS);
router.post("/:id/set/:setName/compute", authMiddleware, insController.computeSet);
router.post("/:id/compute-all", authMiddleware, insController.computeAll);
router.post("/:id/save-output", authMiddleware, insController.saveOutput);
router.post("/:id/save-calibration", authMiddleware, insController.saveCalibration);
router.get("/:id/set/:setName/readings", authMiddleware, insController.getSetReadings);

module.exports = router;
