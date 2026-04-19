// ============================================================
// routes/profileRoutes.js — USER PROFILE API ENDPOINTS
// Base path: /api/profile
// ALL routes are protected — require a valid JWT token
//
// Endpoints:
//   GET    /api/profile/me          → get own profile
//   PUT    /api/profile/update      → update fullName + mobile
//   PUT    /api/profile/photo       → upload/change profile photo
//   PUT    /api/profile/password    → change password
// ============================================================

const express        = require("express");
const router         = express.Router();
const bcrypt         = require("bcryptjs");
const User           = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

// All profile routes require login — apply middleware to all
router.use(authMiddleware);


// ─────────────────────────────────────────────────────────────
// GET /api/profile/me
// Returns the logged-in user's profile (no password)
// req.user.id comes from the decoded JWT via authMiddleware
// ─────────────────────────────────────────────────────────────
router.get("/me", async (req, res) => {
  try {
    // .select("-password") — never send the hashed password to frontend
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// PUT /api/profile/update
// Update fullName and/or mobile number
// Body: { fullName, mobile }
// Does NOT allow changing username, email, role, or status
// ─────────────────────────────────────────────────────────────
router.put("/update", async (req, res) => {
  try {
    const { fullName, mobile } = req.body;

    // Validate mobile if provided
    if (mobile && !/^[0-9]{10}$/.test(mobile)) {
      return res.status(400).json({ message: "Mobile must be exactly 10 digits" });
    }

    // Build update object — only include fields that were sent
    const updates = {};
    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (mobile   !== undefined) updates.mobile   = mobile.trim();

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true }           // Return the updated document
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "Profile updated successfully", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// PUT /api/profile/photo
// Upload or replace profile photo
// Body: { photo } — must be a base64 data URL string
//   e.g. "data:image/jpeg;base64,/9j/4AAQSkZJRgAB..."
//
// SIZE LIMIT: We enforce ~1MB limit on the base64 string.
// A base64 string is ~33% larger than the original binary,
// so 1MB base64 ≈ 750KB original image — enough for a photo.
// ─────────────────────────────────────────────────────────────
router.put("/photo", async (req, res) => {
  try {
    const { photo } = req.body;  

    if (!photo) {
      return res.status(400).json({ message: "No photo provided" });
    }

    // Validate it's actually a base64 image data URL
    const validTypes = ["data:image/jpeg", "data:image/jpg", "data:image/png", "data:image/webp"];
    const isValid = validTypes.some((t) => photo.startsWith(t));
    if (!isValid) {
      return res.status(400).json({ message: "Photo must be a JPEG, PNG, or WebP image" });
    }

    // Enforce size limit: base64 string length > 1_400_000 ≈ > ~1MB image
    // (base64 adds ~33% overhead, so 1_400_000 chars ≈ 1MB file)
    if (photo.length > 1_400_000) {
      return res.status(400).json({ message: "Photo too large. Please use an image under 1MB." });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profilePhoto: photo },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "Photo updated successfully", user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// PUT /api/profile/password
// Change the logged-in user's password
// Body: { currentPassword, newPassword, confirmNewPassword }
//
// Security steps:
// 1. Fetch the user WITH password (needed to verify current)
// 2. bcrypt.compare(currentPassword, stored hash)
// 3. Validate the new password format
// 4. Hash the new password and save
// ─────────────────────────────────────────────────────────────
router.put("/password", async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({ message: "All password fields are required" });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }

    // Password strength: 8+ chars, upper, lower, number, special char
    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
    if (!passRegex.test(newPassword)) {
      return res.status(400).json({
        message: "New password must be 8+ characters with uppercase, lowercase, number & special character"
      });
    }

    // Fetch user WITH password field (we excluded it in other routes)
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password against stored hash
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Don't allow setting the same password
    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      return res.status(400).json({ message: "New password must be different from current password" });
    }

    // Hash new password with salt rounds = 10
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;
