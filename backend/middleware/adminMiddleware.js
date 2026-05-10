// ============================================================
// middleware/adminMiddleware.js — ADMIN ROLE GUARD
// Both Admin and SuperAdmin pass this guard
// Use after authMiddleware to restrict endpoints to admins
// ============================================================

const adminMiddleware = (req, res, next) => {
  if (req.user?.role !== "Admin" && req.user?.role !== "SuperAdmin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin or SuperAdmin only.",
    });
  }
  next();
};

module.exports = adminMiddleware;
