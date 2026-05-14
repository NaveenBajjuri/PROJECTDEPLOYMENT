// ============================================================
// middleware/errorHandler.js — CENTRALIZED ERROR HANDLER
// Must be registered as the LAST middleware in app.js
// ============================================================

/**
 * Centralized error-handling middleware.
 * Any route/service that calls next(err) lands here.
 * Produces a consistent JSON error shape across the entire API.
 */
const errorHandler = (err, req, res, next) => {
  // Log the full error server-side for debugging
  console.error(`[ERROR] ${req.method} ${req.originalUrl} →`, err.message);

  // Mongoose duplicate key (e.g. unique serial number)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `Duplicate value: ${field} already exists`,
    });
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join(", "),
    });
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format",
    });
  }

  // JWT errors (should be caught by authMiddleware, but safety net)
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }

  // Generic fallback
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};

module.exports = errorHandler;
