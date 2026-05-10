// ============================================================
// services/profileService.js — USER PROFILE BUSINESS LOGIC
// Handles profile reads, updates, photo upload, password change
// ============================================================

const bcrypt = require("bcryptjs");
const User = require("../models/User");
const {
  MOBILE_REGEX,
  PASSWORD_REGEX,
  BCRYPT_SALT_ROUNDS,
  MAX_PHOTO_BASE64_LENGTH,
} = require("../constants");

// ─── Get own profile ──────────────────────────────────────────
const getProfile = async (userId) => {
  const user = await User.findById(userId).select("-password");
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return user;
};

// ─── Update fullName and mobile ───────────────────────────────
const updateProfile = async (userId, { fullName, mobile }) => {
  if (mobile && !MOBILE_REGEX.test(mobile)) {
    const err = new Error("Mobile must be exactly 10 digits");
    err.status = 400;
    throw err;
  }

  const updates = {};
  if (fullName !== undefined) updates.fullName = fullName.trim();
  if (mobile !== undefined) updates.mobile = mobile.trim();

  if (Object.keys(updates).length === 0) {
    const err = new Error("No fields to update");
    err.status = 400;
    throw err;
  }

  const user = await User.findByIdAndUpdate(userId, updates, { new: true }).select("-password");
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return user;
};

// ─── Update profile photo ─────────────────────────────────────
const updatePhoto = async (userId, photo) => {
  if (!photo) {
    const err = new Error("No photo provided");
    err.status = 400;
    throw err;
  }

  const validTypes = ["data:image/jpeg", "data:image/jpg", "data:image/png", "data:image/webp"];
  if (!validTypes.some((t) => photo.startsWith(t))) {
    const err = new Error("Photo must be a JPEG, PNG, or WebP image");
    err.status = 400;
    throw err;
  }

  if (photo.length > MAX_PHOTO_BASE64_LENGTH) {
    const err = new Error("Photo too large. Please use an image under 1MB.");
    err.status = 400;
    throw err;
  }

  const user = await User.findByIdAndUpdate(userId, { profilePhoto: photo }, { new: true }).select(
    "-password"
  );
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return user;
};

// ─── Change password ──────────────────────────────────────────
const changePassword = async (userId, { currentPassword, newPassword, confirmNewPassword }) => {
  if (!currentPassword || !newPassword || !confirmNewPassword) {
    const err = new Error("All password fields are required");
    err.status = 400;
    throw err;
  }
  if (newPassword !== confirmNewPassword) {
    const err = new Error("New passwords do not match");
    err.status = 400;
    throw err;
  }
  if (!PASSWORD_REGEX.test(newPassword)) {
    const err = new Error(
      "New password must be 8+ characters with uppercase, lowercase, number & special character"
    );
    err.status = 400;
    throw err;
  }

  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    const err = new Error("Current password is incorrect");
    err.status = 400;
    throw err;
  }

  const isSame = await bcrypt.compare(newPassword, user.password);
  if (isSame) {
    const err = new Error("New password must be different from current password");
    err.status = 400;
    throw err;
  }

  user.password = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  await user.save();
  return { message: "Password changed successfully" };
};

module.exports = { getProfile, updateProfile, updatePhoto, changePassword };
