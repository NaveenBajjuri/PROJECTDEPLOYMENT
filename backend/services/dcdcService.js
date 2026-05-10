// ============================================================
// services/dcdcService.js — DC-DC BUSINESS LOGIC
// ============================================================

const DCDC = require("../models/DCDC");
const { DEVICE_DEFAULT_TEST_POINTS } = require("../constants");
const getUploadService = () => require("./uploadService");

const buildEmptyReadings = () =>
  DEVICE_DEFAULT_TEST_POINTS.map((tp) => ({
    testPoint: tp,
    vin: null,
    vout: null,
    iin: null,
    iout: null,
    efficiency: null,
    temp: null,
    ripple: null,
    load: null,
    freq: null,
    errCount: null,
  }));

const createSingleDCDC = async (data, userId) => {
  const {
    serialNumber,
    converterModel,
    partNo,
    orderNo,
    plugConnected,
    scenario,
    manufacturerName,
  } = data;
  const existing = await DCDC.findOne({ serialNumber: serialNumber.trim() });
  if (existing) {
    const e = new Error("DC-DC with this serial number already exists");
    e.status = 400;
    throw e;
  }
  const doc = new DCDC({
    serialNumber: serialNumber.trim(),
    converterModel: converterModel || "",
    partNo: partNo || "",
    orderNo: orderNo || "",
    qty: 1,
    plugConnected: plugConnected || false,
    scenario: scenario || "",
    manufacturerName: manufacturerName || "",
    sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
    createdBy: userId,
  });
  await doc.save();
  return doc;
};

const createMultipleDCDC = async (data, quantity, userId) => {
  const {
    serialNumber,
    converterModel,
    partNo,
    orderNo,
    plugConnected,
    scenario,
    manufacturerName,
  } = data;
  const created = [],
    skipped = [];
  for (let i = 1; i <= quantity; i++) {
    const sn = `${serialNumber.trim()}-${i}`;
    const existing = await DCDC.findOne({ serialNumber: sn });
    if (existing) {
      skipped.push(sn);
      continue;
    }
    const doc = new DCDC({
      serialNumber: sn,
      converterModel: converterModel || "",
      partNo: partNo || "",
      orderNo: orderNo || "",
      qty: quantity,
      plugConnected: plugConnected || false,
      scenario: scenario || "",
      manufacturerName: manufacturerName || "",
      sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
      createdBy: userId,
    });
    await doc.save();
    created.push(sn);
  }
  return { created, skipped };
};

const createDCDC = async (body, userId) => {
  const quantity = parseInt(body.qty, 10) || 1;
  if (!body.serialNumber?.trim()) {
    const e = new Error("Serial number is required");
    e.status = 400;
    throw e;
  }
  if (quantity === 1) return { type: "single", data: await createSingleDCDC(body, userId) };
  const result = await createMultipleDCDC(body, quantity, userId);
  if (result.created.length === 0) {
    const e = new Error("All serial numbers already exist");
    e.status = 409;
    e.skipped = result.skipped;
    throw e;
  }
  return { type: "batch", ...result };
};

const getAllDCDC = async () =>
  DCDC.find()
    .select("serialNumber converterModel manufacturerName plugConnected createdAt")
    .sort({ createdAt: -1 });

const getDCDCById = async (id) => {
  const dcdc = await DCDC.findById(id);
  if (!dcdc) {
    const e = new Error("DC-DC not found");
    e.status = 404;
    throw e;
  }
  return dcdc;
};

const addSet = async (id) => {
  const dcdc = await DCDC.findById(id);
  if (!dcdc) {
    const e = new Error("DC-DC not found");
    e.status = 404;
    throw e;
  }
  dcdc.sets.push({ setName: `Set${dcdc.sets.length + 1}`, readings: buildEmptyReadings() });
  await dcdc.save();
  return dcdc;
};

const updateSetReadings = async (id, setName, readings) => {
  const dcdc = await DCDC.findById(id);
  if (!dcdc) {
    const e = new Error("DC-DC not found");
    e.status = 404;
    throw e;
  }
  const setIndex = dcdc.sets.findIndex((s) => s.setName === setName);
  if (setIndex === -1) {
    const e = new Error(`${setName} not found`);
    e.status = 404;
    throw e;
  }
  dcdc.sets[setIndex].readings = []; // never store arrays — data lives on disk
  dcdc.markModified("sets");
  await dcdc.save();
  return dcdc;
};

const deleteDCDC = async (id) => {
  const dcdc = await DCDC.findById(id);
  if (!dcdc) {
    const e = new Error("DC-DC not found");
    e.status = 404;
    throw e;
  }
  await getUploadService().deleteDeviceFiles(dcdc);
  await dcdc.deleteOne();
  return dcdc;
};

module.exports = {
  buildEmptyReadings,
  createDCDC,
  getAllDCDC,
  getDCDCById,
  addSet,
  updateSetReadings,
  deleteDCDC,
};
