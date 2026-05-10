// ============================================================
// routes/dcdcRoutes.js — DC-DC ENDPOINT DEFINITIONS
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const dcdcController = require("../controllers/dcdcController");
const validate = require("../validations/validate");
const schemas = require("../validations/schemas");

router.post(
  "/create",
  authMiddleware,
  validate(schemas.createDCDCSchema),
  dcdcController.createDCDC
);
router.get("/all", authMiddleware, dcdcController.getAllDCDC);
router.get("/:id", authMiddleware, dcdcController.getDCDCById);
router.post("/:id/addset", authMiddleware, dcdcController.addSet);
router.put(
  "/:id/data",
  authMiddleware,
  validate(schemas.updateDataSchema),
  dcdcController.updateData
);
router.delete("/:id", authMiddleware, dcdcController.deleteDCDC);

module.exports = router;
