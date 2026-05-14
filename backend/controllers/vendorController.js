// ============================================================
// controllers/vendorController.js — VENDOR HTTP HANDLERS
// ============================================================

const vendorService = require("../services/vendorService");

// POST /api/vendor/create
exports.createVendor = async (req, res, next) => {
  try {
    const vendor = await vendorService.createVendor(req.body, req.user.id);
    res.status(201).json(vendor);
  } catch (err) {
    next(err);
  }
};

// GET /api/vendor/all
exports.getAllVendors = async (req, res, next) => {
  try {
    res.json(await vendorService.getAllVendors());
  } catch (err) {
    next(err);
  }
};

// GET /api/vendor/:id
exports.getVendorById = async (req, res, next) => {
  try {
    res.json(await vendorService.getVendorById(req.params.id));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/vendor/:id
exports.deleteVendor = async (req, res, next) => {
  try {
    await vendorService.deleteVendor(req.params.id);
    res.json({ message: "Vendor deleted successfully" });
  } catch (err) {
    next(err);
  }
};
