// ============================================================
// utils/responseHelpers.js — STANDARD API RESPONSE WRAPPERS
// Keeps controller responses consistent across all endpoints
// ============================================================

/**
 * Send a successful response
 * @param {Object} res - Express response object
 * @param {*} data - Data payload to send
 * @param {string} [message] - Optional success message
 * @param {number} [statusCode=200] - HTTP status code
 */
const sendSuccess = (res, data, message = "Success", statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send an error response
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {number} [statusCode=500] - HTTP status code
 */
const sendError = (res, message, statusCode = 500) => {
  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = { sendSuccess, sendError };
