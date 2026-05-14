// ============================================================
// utils/helpers.js — GENERAL UTILITY FUNCTIONS
// ============================================================

/**
 * Format a date string or Date object to a readable string
 */
export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * Safely parse a float — returns null for NaN/undefined
 */
export const safeFloat = (val) => {
  const n = parseFloat(val);
  return isNaN(n) ? null : n;
};

/**
 * Build initials from a display name (e.g. "Bajjuri Naveen" → "BN")
 */
export const getInitials = (name) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

/**
 * Truncate a string to maxLen characters with ellipsis
 */
export const truncate = (str, maxLen = 30) => {
  if (!str || str.length <= maxLen) return str;
  return str.slice(0, maxLen) + "…";
};

/**
 * Download a string as a file (e.g. JSON export)
 */
export const downloadFile = (content, filename, type = "application/json") => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
