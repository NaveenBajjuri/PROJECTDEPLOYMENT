// ============================================================
// middleware/authMiddleware.js — JWT AUTHENTICATION GUARD
// Provides auth guard, role-based guards, and convenience guards
// ============================================================

const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config/env");

// ── AUTH MIDDLEWARE ───────────────────────────────────────────
// Verifies JWT and attaches decoded payload to req.user
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, role, iat, exp }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

// ── ROLE GUARD FACTORY ────────────────────────────────────────
// requireRole("Admin", "SuperAdmin") — accepts one or more roles
const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${roles.join(", ")}`,
      });
    }
    next();
  };

// ── CONVENIENCE GUARDS ────────────────────────────────────────
// Admin only (does NOT include SuperAdmin — SuperAdmin has separate routes)
const requireAdmin = requireRole("Admin", "SuperAdmin");

// SuperAdmin only
const requireSuperAdmin = requireRole("SuperAdmin");

module.exports = authMiddleware;
module.exports.requireRole = requireRole;
module.exports.requireAdmin = requireAdmin;
module.exports.requireSuperAdmin = requireSuperAdmin;
