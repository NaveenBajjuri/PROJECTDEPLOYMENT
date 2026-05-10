// ============================================================
// services/imuService.js — IMU BUSINESS LOGIC

// ============================================================

const IMU = require("../models/IMU");
const { DEVICE_DEFAULT_TEST_POINTS } = require("../constants");
const getUploadService = () => require("./uploadService");

const buildEmptyReadings = () =>
  DEVICE_DEFAULT_TEST_POINTS.map((tp) => ({
    testPoint: tp,
    accelX: null,
    accelY: null,
    accelZ: null,
    gyroX: null,
    gyroY: null,
    gyroZ: null,
    magX: null,
    magY: null,
    magZ: null,
    errCount: null,
  }));

const createIMU = async (body, userId) => {
  const { serialNumber, sensorModel, partNo, orderNo, scenario, manufacturerName } = body;
  const quantity = parseInt(body.qty, 10) || 1;
  if (!serialNumber?.trim()) {
    const e = new Error("Serial number is required");
    e.status = 400;
    throw e;
  }

  if (quantity === 1) {
    const existing = await IMU.findOne({ serialNumber: serialNumber.trim() });
    if (existing) {
      const e = new Error("Serial number already exists");
      e.status = 409;
      throw e;
    }
    const imu = new IMU({
      serialNumber: serialNumber.trim(),
      sensorModel: sensorModel?.trim() || "",
      partNo: partNo?.trim() || "",
      orderNo: orderNo?.trim() || "",
      qty: 1,
      scenario: scenario?.trim() || "",
      manufacturerName: manufacturerName?.trim() || "",
      sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
      createdBy: userId,
    });
    await imu.save();
    return { type: "single", imu, created: 1 };
  }

  const created = [],
    skipped = [];
  for (let i = 1; i <= quantity; i++) {
    const sn = `${serialNumber.trim()}-${i}`;
    const existing = await IMU.findOne({ serialNumber: sn });
    if (existing) {
      skipped.push(sn);
      continue;
    }
    const imu = new IMU({
      serialNumber: sn,
      sensorModel: sensorModel?.trim() || "",
      partNo: partNo?.trim() || "",
      orderNo: orderNo?.trim() || "",
      qty: quantity,
      scenario: scenario?.trim() || "",
      manufacturerName: manufacturerName?.trim() || "",
      sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
      createdBy: userId,
    });
    await imu.save();
    created.push(sn);
  }
  if (created.length === 0) {
    const e = new Error("All serial numbers already exist");
    e.status = 409;
    e.skipped = skipped;
    throw e;
  }
  return { type: "batch", created, skipped, count: created.length };
};

const getAllIMU = async () =>
  IMU.find().select("serialNumber sensorModel manufacturerName createdAt").sort({ createdAt: -1 });

const getIMUById = async (id) => {
  const imu = await IMU.findById(id);
  if (!imu) {
    const e = new Error("IMU not found");
    e.status = 404;
    throw e;
  }
  return imu;
};

const addSet = async (id) => {
  const imu = await IMU.findById(id);
  if (!imu) {
    const e = new Error("IMU not found");
    e.status = 404;
    throw e;
  }
  imu.sets.push({ setName: `Set${imu.sets.length + 1}`, readings: buildEmptyReadings() });
  await imu.save();
  return imu;
};

const updateSetReadings = async (id, setName, readings) => {
  const imu = await IMU.findById(id);
  if (!imu) {
    const e = new Error("IMU not found");
    e.status = 404;
    throw e;
  }
  const setIndex = imu.sets.findIndex((s) => s.setName === setName);
  if (setIndex === -1) {
    const e = new Error(`${setName} not found`);
    e.status = 404;
    throw e;
  }
  imu.sets[setIndex].readings = []; // never store arrays — data lives on disk
  imu.markModified("sets");
  await imu.save();
  return imu;
};

const deleteIMU = async (id) => {
  const imu = await IMU.findById(id);
  if (!imu) {
    const e = new Error("IMU not found");
    e.status = 404;
    throw e;
  }
  await getUploadService().deleteDeviceFiles(imu);
  await imu.deleteOne();
  return imu;
};

module.exports = {
  buildEmptyReadings,
  createIMU,
  getAllIMU,
  getIMUById,
  addSet,
  updateSetReadings,
  deleteIMU,
};
