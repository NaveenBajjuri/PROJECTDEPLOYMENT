// ============================================================
// routes/userRoutes.js — USER & AUTH ENDPOINT DEFINITIONS
// Validation middleware applied at the route level
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const userController = require("../controllers/userController");
const validate = require("../validations/validate");
const schemas = require("../validations/schemas");

// Public
router.post("/register", validate(schemas.registerSchema), userController.registerUser);
router.post("/login", validate(schemas.loginSchema), userController.loginUser);

// Admin-only
router.get("/pending", authMiddleware, adminMiddleware, userController.getPendingUsers);
router.get("/", authMiddleware, adminMiddleware, userController.getAllUsers);
router.put("/approve/:id", authMiddleware, adminMiddleware, userController.approveUser);
router.put("/reject/:id", authMiddleware, adminMiddleware, userController.rejectUser);
router.put(
  "/change-role/:id",
  authMiddleware,
  adminMiddleware,
  validate(schemas.changeRoleSchema),
  userController.changeUserRole
);

module.exports = router;
