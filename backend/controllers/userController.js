// ============================================================
// controllers/userController.js — USER/AUTH HTTP HANDLERS
// ============================================================

const userService = require("../services/userService");

// POST /api/users/register
exports.registerUser = async (req, res, next) => {
  try {
    const result = await userService.registerUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

// POST /api/users/login
exports.loginUser = async (req, res, next) => {
  try {
    const result = await userService.loginUser(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

// GET /api/users/pending  [Admin]
exports.getPendingUsers = async (req, res, next) => {
  try {
    res.json(await userService.getPendingUsers());
  } catch (err) {
    next(err);
  }
};

// GET /api/users/  [Admin]
exports.getAllUsers = async (req, res, next) => {
  try {
    res.json(await userService.getAllUsers());
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/approve/:id  [Admin]
exports.approveUser = async (req, res, next) => {
  try {
    res.json(await userService.approveUser(req.params.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/reject/:id  [Admin]
exports.rejectUser = async (req, res, next) => {
  try {
    res.json(await userService.rejectUser(req.params.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/change-role/:id  [Admin]
exports.changeUserRole = async (req, res, next) => {
  try {
    res.json(await userService.changeUserRole(req.params.id, req.body.role));
  } catch (err) {
    next(err);
  }
};
