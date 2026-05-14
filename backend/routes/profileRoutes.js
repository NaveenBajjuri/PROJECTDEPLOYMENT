// ============================================================
// routes/profileRoutes.js — PROFILE ENDPOINT DEFINITIONS
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const profileController = require("../controllers/profileController");
const validate = require("../validations/validate");
const schemas = require("../validations/schemas");

router.use(authMiddleware);

router.get("/me", profileController.getProfile);
router.put("/update", validate(schemas.updateProfileSchema), profileController.updateProfile);
router.put("/photo", profileController.updatePhoto);
router.put("/password", validate(schemas.changePasswordSchema), profileController.changePassword);

module.exports = router;
