// ============================================================
// controllers/profileController.js — PROFILE HTTP HANDLERS
// ============================================================

const profileService = require("../services/profileService");

// GET /api/profile/me
exports.getProfile = async (req, res, next) => {
  try {
    res.json(await profileService.getProfile(req.user.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/profile/update
exports.updateProfile = async (req, res, next) => {
  try {
    const user = await profileService.updateProfile(req.user.id, req.body);
    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/profile/photo
exports.updatePhoto = async (req, res, next) => {
  try {
    const user = await profileService.updatePhoto(req.user.id, req.body.photo);
    res.json({ message: "Photo updated successfully", user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/profile/password
exports.changePassword = async (req, res, next) => {
  try {
    res.json(await profileService.changePassword(req.user.id, req.body));
  } catch (err) {
    next(err);
  }
};
