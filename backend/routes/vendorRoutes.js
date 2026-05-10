// ============================================================
// routes/vendorRoutes.js — VENDOR ENDPOINT DEFINITIONS
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const vendorController = require("../controllers/vendorController");

router.post("/create", authMiddleware, vendorController.createVendor);
router.get("/all", authMiddleware, vendorController.getAllVendors);
router.get("/:id", authMiddleware, vendorController.getVendorById);
router.delete("/:id", authMiddleware, vendorController.deleteVendor);

module.exports = router;
