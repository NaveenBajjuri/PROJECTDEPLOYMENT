// ============================================================
// routes/demandRoutes.js — DEMAND ENDPOINT DEFINITIONS
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const demandController = require("../controllers/demandController");

router.post("/create", authMiddleware, demandController.createDemand);
router.get("/all", authMiddleware, demandController.getAllDemands);
router.get("/:id", authMiddleware, demandController.getDemandById);
router.put("/:id/complete", authMiddleware, demandController.markCompleted);
router.delete("/:id", authMiddleware, demandController.deleteDemand);

module.exports = router;
