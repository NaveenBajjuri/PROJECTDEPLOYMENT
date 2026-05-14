// ============================================================
// services/insService.js — INS BUSINESS LOGIC
// ============================================================

const INS = require("../models/INS");
const { INS_DEFAULT_RATES } = require("../constants");
// lazy-require to avoid circular dependency
const getUploadService = () => require("./uploadService");

// ─── Build empty readings for a new set ──────────────────────
const buildEmptyReadings = () =>
  INS_DEFAULT_RATES.map((rate) => ({
    rate,
    gyroX: null,
    gyroY: null,
    gyroZ: null,
    accX: null,
    accY: null,
    accZ: null,
    temp: null,
    accTemp: null,
    errCount: null,
  }));

// ─── Create ───────────────────────────────────────────────────
const createINS = async (data, userId) => {
  const { serialNumber, scenario, dcdcSerialNo, dcdcConverter, partNo, orderNo, imu, qty } = data;
  const existing = await INS.findOne({ serialNumber: serialNumber.trim() });
  if (existing) {
    const e = new Error("Serial number already exists");
    e.status = 400;
    throw e;
  }
  const newINS = new INS({
    serialNumber: serialNumber.trim(),
    scenario: scenario || "",
    dcdcSerialNo: dcdcSerialNo || "",
    dcdcConverter: dcdcConverter || "",
    partNo: partNo || "",
    orderNo: orderNo || "",
    imu: imu || "",
    qty: qty || 1,
    sets: [],
    createdBy: userId,
  });
  await newINS.save();
  return newINS;
};

// ─── Get all (summary) ────────────────────────────────────────
const getAllINS = async () =>
  INS.find()
    .select("serialNumber scenario createdAt createdBy")
    .populate("createdBy", "fullName username email")
    .sort({ createdAt: -1 });

// ─── Get by ID ────────────────────────────────────────────────
const getINSById = async (id) => {
  const ins = await INS.findById(id).populate("createdBy", "fullName username email");
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  return ins;
};

// ─── Update scenario ──────────────────────────────────────────
const updateScenario = async (id, scenario) => {
  const ins = await INS.findByIdAndUpdate(id, { scenario }, { new: true });
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  return ins;
};

// ─── Add empty set ────────────────────────────────────────────
const addSet = async (id) => {
  const ins = await INS.findById(id);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  ins.sets.push({ setName: `Set${ins.sets.length + 1}`, readings: buildEmptyReadings() });
  await ins.save();
  return ins;
};

// ─── Update readings for a set (manual entry) ────────────────
const updateSetReadings = async (id, setName, readings) => {
  const ins = await INS.findById(id);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  const setIndex = ins.sets.findIndex((s) => s.setName.toLowerCase() === setName.toLowerCase());
  if (setIndex === -1) {
    const e = new Error(`${setName} not found`);
    e.status = 404;
    throw e;
  }
  // Store readings in DB when provided (used by calibration graphing and compute)
  if (Array.isArray(readings) && readings.length > 0) {
    ins.sets[setIndex].readings = readings;
  }
  ins.markModified("sets");
  await ins.save();
  return ins;
};

// ─── Upsert set readings (manual import) ─────────────────────
const saveSet = async (id, setName, readings) => {
  const ins = await INS.findById(id);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  const existingIndex = ins.sets.findIndex((s) => s.setName.toLowerCase() === setName.toLowerCase());
  if (existingIndex !== -1) {
    // Only update readings if provided; preserve existing readings otherwise
    if (Array.isArray(readings) && readings.length > 0) {
      ins.sets[existingIndex].readings = readings;
    }
  } else {
    ins.sets.push({ setName, files: {}, readings: Array.isArray(readings) ? readings : [] });
  }
  ins.markModified("sets");
  await ins.save();
  return ins;
};

// ─── Delete INS + associated files on disk ───────────────────
const deleteINS = async (id) => {
  const ins = await INS.findById(id);
  if (!ins) {
    const e = new Error("INS not found");
    e.status = 404;
    throw e;
  }
  // Remove stored files from Docker volume before deleting the DB record
  await getUploadService().deleteDeviceFiles(ins);
  await ins.deleteOne();
  return ins;
};

module.exports = {
  buildEmptyReadings,
  createINS,
  getAllINS,
  getINSById,
  updateScenario,
  addSet,
  updateSetReadings,
  saveSet,
  deleteINS,
};
