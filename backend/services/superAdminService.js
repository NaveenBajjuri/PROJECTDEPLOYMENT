// ============================================================
// services/superAdminService.js — SUPERADMIN BUSINESS LOGIC
// ============================================================
// All operations here require SuperAdmin role (enforced in routes).
// SuperAdmin can:
//   - View/create/delete Admin accounts
//   - View all users (except SuperAdmin)
//   - Change any user's role (not SuperAdmin)
//   - Approve/reject users
//   - Get dashboard stats
//   - Change own password
// ============================================================

const bcrypt = require("bcryptjs");
const User = require("../models/User");
const {
  PASSWORD_REGEX,
  EMAIL_REGEX,
  MOBILE_REGEX,
  SUPERADMIN_ASSIGNABLE_ROLES,
  BCRYPT_SALT_ROUNDS,
} = require("../constants");

// ─── Get dashboard stats ──────────────────────────────────────
const getStats = async () => {
  const [totalAdmins, totalUsers, pendingUsers] = await Promise.all([
    User.countDocuments({ role: "Admin" }),
    User.countDocuments({ role: { $nin: ["SuperAdmin", "Admin"] } }),
    User.countDocuments({ status: "pending", role: { $nin: ["SuperAdmin"] } }),
  ]);
  return { totalAdmins, totalUsers, pendingUsers };
};

// ─── Get all Admins ───────────────────────────────────────────
const getAdmins = async () =>
  User.find({ role: "Admin" }).select("-password").sort({ createdAt: -1 });

// ─── Create Admin account (SuperAdmin only) ───────────────────
const createAdmin = async ({ username, email, password, mobile, fullName }) => {
  if (!username || username.length < 4) {
    const err = new Error("Username must be at least 4 characters");
    err.status = 400;
    throw err;
  }
  if (!EMAIL_REGEX.test(email)) {
    const err = new Error("Invalid email format");
    err.status = 400;
    throw err;
  }
  if (!PASSWORD_REGEX.test(password)) {
    const err = new Error(
      "Password must be 8+ chars with uppercase, lowercase, number & special char"
    );
    err.status = 400;
    throw err;
  }
  if (!MOBILE_REGEX.test(mobile)) {
    const err = new Error("Mobile must be 10 digits");
    err.status = 400;
    throw err;
  }

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    const err = new Error("Username or email already exists");
    err.status = 400;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  await User.create({
    username,
    email,
    password: hashedPassword,
    mobile,
    fullName: fullName || "",
    role: "Admin",
    status: "approved", // Admin accounts created by SuperAdmin are auto-approved
  });
  return { message: `Admin '${username}' created successfully.` };
};

// ─── Delete Admin account ─────────────────────────────────────
const deleteAdmin = async (id) => {
  const user = await User.findById(id);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  if (user.role === "SuperAdmin") {
    const err = new Error("Cannot delete SuperAdmin account.");
    err.status = 403;
    throw err;
  }
  await User.findByIdAndDelete(id);
  return { message: `Admin '${user.username}' deleted successfully.` };
};

// ─── Get all users (excludes SuperAdmin) ──────────────────────
const getAllUsers = async () =>
  User.find({ role: { $ne: "SuperAdmin" } })
    .select("-password")
    .sort({ createdAt: -1 });

// ─── Get pending users ────────────────────────────────────────
const getPendingUsers = async () =>
  User.find({ status: "pending", role: { $nin: ["SuperAdmin"] } }).select("-password");

// ─── Approve user ─────────────────────────────────────────────
const approveUser = async (id) => {
  const user = await User.findByIdAndUpdate(id, { status: "approved" }, { new: true });
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return { message: "User approved successfully." };
};

// ─── Reject user ──────────────────────────────────────────────
const rejectUser = async (id) => {
  const user = await User.findByIdAndUpdate(id, { status: "rejected" }, { new: true });
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return { message: "User rejected successfully." };
};

// ─── Delete any user ──────────────────────────────────────────
const deleteUser = async (id) => {
  const user = await User.findById(id);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  if (user.role === "SuperAdmin") {
    const err = new Error("Cannot delete SuperAdmin account.");
    err.status = 403;
    throw err;
  }
  await User.findByIdAndDelete(id);
  return { message: `User '${user.username}' deleted successfully.` };
};

// ─── Change any user's role ───────────────────────────────────
const changeUserRole = async (id, role) => {
  if (!SUPERADMIN_ASSIGNABLE_ROLES.includes(role)) {
    const err = new Error("Invalid role");
    err.status = 400;
    throw err;
  }
  const user = await User.findById(id);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  if (user.role === "SuperAdmin") {
    const err = new Error("Cannot change SuperAdmin's role.");
    err.status = 403;
    throw err;
  }
  user.role = role;
  if (role === "Admin") user.status = "approved";
  await user.save();
  return { message: `Role updated to ${role}` };
};

// ─── Change SuperAdmin's own password ─────────────────────────
const changePassword = async (superAdminId, { currentPassword, newPassword, confirmPassword }) => {
  if (!PASSWORD_REGEX.test(newPassword)) {
    const err = new Error(
      "New password must be 8+ chars with uppercase, lowercase, number & special char"
    );
    err.status = 400;
    throw err;
  }
  if (newPassword !== confirmPassword) {
    const err = new Error("Passwords do not match");
    err.status = 400;
    throw err;
  }
  const user = await User.findById(superAdminId);
  if (!user) {
    const err = new Error("Account not found");
    err.status = 404;
    throw err;
  }
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    const err = new Error("Current password is incorrect");
    err.status = 400;
    throw err;
  }
  user.password = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  await user.save();
  return { message: "Password changed successfully." };
};

module.exports = {
  getStats,
  getAdmins,
  createAdmin,
  deleteAdmin,
  getAllUsers,
  getPendingUsers,
  approveUser,
  rejectUser,
  deleteUser,
  changeUserRole,
  changePassword,
};
