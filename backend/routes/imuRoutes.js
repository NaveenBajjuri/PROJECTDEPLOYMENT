// ============================================================
// routes/imuRoutes.js — IMU ENDPOINT DEFINITIONS
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const imuController = require("../controllers/imuController");
const validate = require("../validations/validate");
const schemas = require("../validations/schemas");

router.post("/create", authMiddleware, validate(schemas.createIMUSchema), imuController.createIMU);
router.get("/all", authMiddleware, imuController.getAllIMU);
router.get("/:id", authMiddleware, imuController.getIMUById);
router.delete("/:id", authMiddleware, imuController.deleteIMU);

module.exports = router;
