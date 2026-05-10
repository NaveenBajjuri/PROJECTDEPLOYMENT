// ============================================================
// controllers/dcdcController.js — DC-DC HTTP HANDLERS (REFACTORED)
// ============================================================

const dcdcService = require("../services/dcdcService");

// POST /api/dcdc/create
exports.createDCDC = async (req, res, next) => {
  try {
    const result = await dcdcService.createDCDC(req.body, req.user.id);
    if (result.type === "single") return res.status(201).json(result.data);
    res.status(201).json({
      message: `${result.created.length} DC-DC unit(s) created successfully`,
      created: result.created,
      skipped: result.skipped,
      count: result.created.length,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/dcdc/all
exports.getAllDCDC = async (req, res, next) => {
  try {
    res.json(await dcdcService.getAllDCDC());
  } catch (err) {
    next(err);
  }
};

// GET /api/dcdc/:id
exports.getDCDCById = async (req, res, next) => {
  try {
    res.json(await dcdcService.getDCDCById(req.params.id));
  } catch (err) {
    next(err);
  }
};

// POST /api/dcdc/:id/addset
exports.addSet = async (req, res, next) => {
  try {
    const dcdc = await dcdcService.addSet(req.params.id);
    res.json({ message: `${dcdc.sets[dcdc.sets.length - 1].setName} added`, dcdc });
  } catch (err) {
    next(err);
  }
};

// PUT /api/dcdc/:id/data  (manual entry — unchanged)
exports.updateData = async (req, res, next) => {
  try {
    const { setName, readings } = req.body;
    const dcdc = await dcdcService.updateSetReadings(req.params.id, setName, readings);
    res.json({ message: "Data saved successfully", dcdc });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/dcdc/:id
exports.deleteDCDC = async (req, res, next) => {
  try {
    await dcdcService.deleteDCDC(req.params.id);
    res.json({ message: "DC-DC deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// Exported for use in other modules
exports.buildEmptyReadings = dcdcService.buildEmptyReadings;
