// ============================================================
// services/userService.js — USER / AUTH BUSINESS LOGIC
// Handles user registration, login, and admin approval workflow
// ============================================================

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const {
  PASSWORD_REGEX,
  EMAIL_REGEX,
  MOBILE_REGEX,
  REGISTERABLE_ROLES,
  ADMIN_ASSIGNABLE_ROLES,
  BCRYPT_SALT_ROUNDS,
  JWT_EXPIRY,
} = require("../constants");

// ─── Register new user ────────────────────────────────────────
const registerUser = async (body) => {
  const { username, email, password, confirmPassword, mobile, role } = body;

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
      "Password must be 8+ characters with uppercase, lowercase, number & special character"
    );
    err.status = 400;
    throw err;
  }
  if (password !== confirmPassword) {
    const err = new Error("Passwords do not match");
    err.status = 400;
    throw err;
  }
  if (!MOBILE_REGEX.test(mobile)) {
    const err = new Error("Mobile must be 10 digits");
    err.status = 400;
    throw err;
  }

  // Block self-registration as Admin or SuperAdmin
  if (!REGISTERABLE_ROLES.includes(role)) {
    const err = new Error("You cannot register with this role. Please select a valid role.");
    err.status = 400;
    throw err;
  }

  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser) {
    const err = new Error("User already exists");
    err.status = 400;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  // All self-registered users start as pending — admin must approve
  const newUser = new User({
    username,
    email,
    password: hashedPassword,
    mobile,
    role,
    status: "pending",
  });
  await newUser.save();
  return { message: "Registration successful. Please wait for admin approval." };
};

// ─── Login user ───────────────────────────────────────────────
const loginUser = async ({ username, password }) => {
  const user = await User.findOne({ username });
  if (!user) {
    const err = new Error("User not found");
    err.status = 400;
    throw err;
  }
  if (user.status !== "approved") {
    const err = new Error("Account not approved yet");
    err.status = 403;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const err = new Error("Invalid password");
    err.status = 400;
    throw err;
  }

  const token = jwt.sign({ id: user._id, role: user.role }, require("../config/env").JWT_SECRET, {
    expiresIn: JWT_EXPIRY,
  });

  return { token, role: user.role };
};

// ─── Get pending users (admin) ────────────────────────────────
const getPendingUsers = async () => User.find({ status: "pending" }).select("-password");

// ─── Get all users (admin) ────────────────────────────────────
const getAllUsers = async () => User.find().select("-password");

// ─── Approve user (admin) ─────────────────────────────────────
const approveUser = async (id) => {
  const user = await User.findByIdAndUpdate(id, { status: "approved" }, { new: true });
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return { message: "User approved successfully" };
};

// ─── Reject user (admin) ──────────────────────────────────────
const rejectUser = async (id) => {
  const user = await User.findByIdAndUpdate(id, { status: "rejected" }, { new: true });
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return { message: "User rejected successfully" };
};

// ─── Change user role (admin) ─────────────────────────────────
const changeUserRole = async (id, role) => {
  if (!ADMIN_ASSIGNABLE_ROLES.includes(role)) {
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
  // Protect SuperAdmin accounts from being modified by Admin routes
  if (user.role === "SuperAdmin") {
    const err = new Error("Cannot modify SuperAdmin account");
    err.status = 403;
    throw err;
  }
  user.role = role;
  if (role === "Admin") user.status = "approved";
  await user.save();
  return { message: `Role updated to ${role}` };
};

module.exports = {
  registerUser,
  loginUser,
  getPendingUsers,
  getAllUsers,
  approveUser,
  rejectUser,
  changeUserRole,
};
