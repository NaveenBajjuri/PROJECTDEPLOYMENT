// ============================================================
// controllers/cableHarnessController.js — CABLE HARNESS HTTP HANDLERS
// ============================================================

const cableHarnessService = require("../services/cableHarnessService");

// POST /api/cable-harness/create
exports.createCableHarness = async (req, res, next) => {
  try {
    const result = await cableHarnessService.createCableHarness(req.body, req.user.id);
    if (result.type === "single") return res.status(201).json(result.data);
    res.status(201).json({
      message: `${result.created.length} Cable Harness unit(s) created successfully`,
      created: result.created,
      skipped: result.skipped,
      count: result.created.length,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/cable-harness/all
exports.getAllCableHarness = async (req, res, next) => {
  try {
    res.json(await cableHarnessService.getAllCableHarness());
  } catch (err) {
    next(err);
  }
};

// GET /api/cable-harness/:id
exports.getCableHarnessById = async (req, res, next) => {
  try {
    res.json(await cableHarnessService.getCableHarnessById(req.params.id));
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cable-harness/:id
exports.deleteCableHarness = async (req, res, next) => {
  try {
    await cableHarnessService.deleteCableHarness(req.params.id);
    res.json({ message: "Cable Harness deleted successfully" });
  } catch (err) {
    next(err);
  }
};

