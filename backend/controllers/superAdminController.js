// ============================================================
// controllers/superAdminController.js — SUPERADMIN HTTP HANDLERS
// ============================================================

const superAdminService = require("../services/superAdminService");

// GET /api/superadmin/stats
exports.getStats = async (req, res, next) => {
  try {
    res.json(await superAdminService.getStats());
  } catch (err) {
    next(err);
  }
};

// GET /api/superadmin/admins
exports.getAdmins = async (req, res, next) => {
  try {
    res.json(await superAdminService.getAdmins());
  } catch (err) {
    next(err);
  }
};

// POST /api/superadmin/admins
exports.createAdmin = async (req, res, next) => {
  try {
    const result = await superAdminService.createAdmin(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/superadmin/admins/:id
exports.deleteAdmin = async (req, res, next) => {
  try {
    res.json(await superAdminService.deleteAdmin(req.params.id));
  } catch (err) {
    next(err);
  }
};

// GET /api/superadmin/users
exports.getAllUsers = async (req, res, next) => {
  try {
    res.json(await superAdminService.getAllUsers());
  } catch (err) {
    next(err);
  }
};

// GET /api/superadmin/users/pending
exports.getPendingUsers = async (req, res, next) => {
  try {
    res.json(await superAdminService.getPendingUsers());
  } catch (err) {
    next(err);
  }
};

// PUT /api/superadmin/users/:id/approve
exports.approveUser = async (req, res, next) => {
  try {
    res.json(await superAdminService.approveUser(req.params.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/superadmin/users/:id/reject
exports.rejectUser = async (req, res, next) => {
  try {
    res.json(await superAdminService.rejectUser(req.params.id));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/superadmin/users/:id
exports.deleteUser = async (req, res, next) => {
  try {
    res.json(await superAdminService.deleteUser(req.params.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/superadmin/users/:id/role
exports.changeUserRole = async (req, res, next) => {
  try {
    res.json(await superAdminService.changeUserRole(req.params.id, req.body.role));
  } catch (err) {
    next(err);
  }
};

// PUT /api/superadmin/change-password
exports.changePassword = async (req, res, next) => {
  try {
    res.json(await superAdminService.changePassword(req.user.id, req.body));
  } catch (err) {
    next(err);
  }
};
