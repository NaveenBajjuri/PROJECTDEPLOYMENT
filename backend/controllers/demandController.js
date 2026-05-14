// ============================================================
// controllers/demandController.js — DEMAND HTTP HANDLERS
// ============================================================

const demandService = require("../services/demandService");

// POST /api/demands/create
exports.createDemand = async (req, res, next) => {
  try {
    const demand = await demandService.createDemand(req.body, req.user.id);
    res.status(201).json(demand);
  } catch (err) {
    next(err);
  }
};

// GET /api/demands/all
exports.getAllDemands = async (req, res, next) => {
  try {
    res.json(await demandService.getAllDemands());
  } catch (err) {
    next(err);
  }
};

// GET /api/demands/:id
exports.getDemandById = async (req, res, next) => {
  try {
    res.json(await demandService.getDemandById(req.params.id));
  } catch (err) {
    next(err);
  }
};

// PUT /api/demands/:id/complete
exports.markCompleted = async (req, res, next) => {
  try {
    const demand = await demandService.markCompleted(req.params.id);
    res.json({ message: "Demand marked as completed", demand });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/demands/:id
exports.deleteDemand = async (req, res, next) => {
  try {
    await demandService.deleteDemand(req.params.id);
    res.json({ message: "Demand deleted successfully" });
  } catch (err) {
    next(err);
  }
};
