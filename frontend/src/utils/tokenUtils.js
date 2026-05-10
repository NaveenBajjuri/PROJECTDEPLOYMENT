// ============================================================
// utils/tokenUtils.js — JWT TOKEN UTILITIES
// Centralizes token read/decode/clear logic
// ============================================================

/**
 * Decode a JWT payload without a library.
 * Returns null if the token is missing or malformed.
 */
export const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
};

/** Get the stored JWT from localStorage */
export const getToken = () => localStorage.getItem("token");

/** Remove the stored JWT (logout) */
export const clearToken = () => localStorage.removeItem("token");

/** Store a JWT in localStorage */
export const setToken = (token) => localStorage.setItem("token", token);

/**
 * Read the role from the stored JWT.
 * Returns null if no token or token cannot be decoded.
 */
export const getRoleFromToken = () => {
  const token = getToken();
  if (!token) return null;
  const decoded = decodeToken(token);
  return decoded?.role || null;
};

/**
 * Check if the stored token is expired.
 * Returns true if expired or missing.
 */
export const isTokenExpired = () => {
  const token = getToken();
  if (!token) return true;
  const decoded = decodeToken(token);
  if (!decoded) return true;
  return decoded.exp && decoded.exp * 1000 < Date.now();
};
