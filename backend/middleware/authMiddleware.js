// ============================================================
// middleware/authMiddleware.js — JWT TOKEN VERIFICATION
// This runs BEFORE protected routes to check if user is logged in
// "Middleware" = a function that runs between request and response
// ============================================================

const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {

  // Get the Authorization header from the request
  // Format: "Bearer eyJhbGci..."
  const authHeader = req.headers.authorization;

  // If no token at all → reject
  if (!authHeader) {
    return res.status(401).json({ message: "Access denied. No token provided." });
  }

  try {
    // Split "Bearer TOKEN" → take index [1] which is the actual token
    const token = authHeader.split(" ")[1];

    // jwt.verify checks:
    // 1. Is the token valid?
    // 2. Has it expired?
    // 3. Was it signed with our JWT_SECRET?
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach decoded user info to req so routes can use it
    // decoded contains: { id, role, iat, exp }
    req.user = decoded;

    // next() = "continue to the actual route handler"
    next();

  } catch (error) {
    // Token is invalid or expired
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = authMiddleware;