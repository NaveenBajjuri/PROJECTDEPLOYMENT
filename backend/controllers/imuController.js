// ============================================================
// controllers/imuController.js — IMU HTTP HANDLERS (REFACTORED)
// ============================================================

const imuService = require("../services/imuService");

// POST /api/imu/create
exports.createIMU = async (req, res, next) => {
  try {
    const result = await imuService.createIMU(req.body, req.user?.id);
    if (result.type === "single")
      return res
        .status(201)
        .json({ message: "IMU created successfully", imu: result.imu, created: 1 });
    res.status(201).json({
      message: `${result.count} IMU unit(s) created successfully`,
      created: result.created,
      skipped: result.skipped,
      count: result.count,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/imu/all
exports.getAllIMU = async (req, res, next) => {
  try {
    res.json(await imuService.getAllIMU());
  } catch (err) {
    next(err);
  }
};

// GET /api/imu/:id
exports.getIMUById = async (req, res, next) => {
  try {
    res.json(await imuService.getIMUById(req.params.id));
  } catch (err) {
    next(err);
  }
};

// POST /api/imu/:id/addset
exports.addSet = async (req, res, next) => {
  try {
    const imu = await imuService.addSet(req.params.id);
    res.json({ message: `${imu.sets[imu.sets.length - 1].setName} added`, imu });
  } catch (err) {
    next(err);
  }
};

// PUT /api/imu/:id/data  (manual entry — unchanged)
exports.updateData = async (req, res, next) => {
  try {
    const { setName, readings } = req.body;
    const imu = await imuService.updateSetReadings(req.params.id, setName, readings);
    res.json({ message: "Data saved successfully", imu });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/imu/:id
exports.deleteIMU = async (req, res, next) => {
  try {
    await imuService.deleteIMU(req.params.id);
    res.json({ message: "IMU deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// Exported for use in other modules
exports.buildEmptyReadings = imuService.buildEmptyReadings;
