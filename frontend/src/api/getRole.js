// getRoleFromToken.js
// Reads the user's role from the JWT stored in localStorage.
// The JWT payload (middle part) is base64-encoded JSON.
// We decode it client-side — no API call needed.
export function getRoleFromToken() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
    return payload.role || null;
  } catch {
    return null;
  }
}
