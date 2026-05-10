// ============================================================
// routes/superAdminRoutes.js — SUPERADMIN ONLY API ENDPOINTS
// ============================================================
// ALL routes require: authMiddleware + requireSuperAdmin
//
// Architecture: Routes → Controllers → Services → Models
// ============================================================

const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { requireSuperAdmin } = require("../middleware/authMiddleware");
const ctrl = require("../controllers/superAdminController");

// Apply auth + SuperAdmin guard to ALL routes in this file
router.use(authMiddleware, requireSuperAdmin);

// ── Dashboard stats ───────────────────────────────────────────
router.get("/stats", ctrl.getStats);

// ── Admin management ──────────────────────────────────────────
router.get("/admins", ctrl.getAdmins);
router.post("/admins", ctrl.createAdmin);
router.delete("/admins/:id", ctrl.deleteAdmin);

// ── User management ───────────────────────────────────────────
router.get("/users", ctrl.getAllUsers);
router.get("/users/pending", ctrl.getPendingUsers);
router.put("/users/:id/approve", ctrl.approveUser);
router.put("/users/:id/reject", ctrl.rejectUser);
router.delete("/users/:id", ctrl.deleteUser);
router.put("/users/:id/role", ctrl.changeUserRole);

// ── Self-management ───────────────────────────────────────────
router.put("/change-password", ctrl.changePassword);

module.exports = router;
