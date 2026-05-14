// ============================================================
// services/cableHarnessService.js — CABLE HARNESS BUSINESS LOGIC
// ============================================================

const CableHarness = require("../models/CableHarness");
const { DEVICE_DEFAULT_TEST_POINTS } = require("../constants");
const getUploadService = () => require("./uploadService");

const createSingleCableHarness = async (data, userId) => {
  const {
    serialNumber,
    harnessModel,
    partNo,
    orderNo,
    connectorType,
    cableLength,
    scenario,
    manufacturerName,
  } = data;
  const existing = await CableHarness.findOne({ serialNumber: serialNumber.trim() });
  if (existing) {
    const e = new Error("Cable Harness with this serial number already exists");
    e.status = 400;
    throw e;
  }
  const doc = new CableHarness({
    serialNumber: serialNumber.trim(),
    harnessModel: harnessModel || "",
    partNo: partNo || "",
    orderNo: orderNo || "",
    qty: 1,
    connectorType: connectorType || "",
    cableLength: cableLength ? parseFloat(cableLength) : null,
    scenario: scenario || "",
    manufacturerName: manufacturerName || "",
    createdBy: userId,
  });
  await doc.save();
  return doc;
};

const createMultipleCableHarness = async (data, quantity, userId) => {
  const {
    serialNumber,
    harnessModel,
    partNo,
    orderNo,
    connectorType,
    cableLength,
    scenario,
    manufacturerName,
  } = data;
  const created = [],
    skipped = [];
  for (let i = 1; i <= quantity; i++) {
    const sn = `${serialNumber.trim()}-${i}`;
    const existing = await CableHarness.findOne({ serialNumber: sn });
    if (existing) {
      skipped.push(sn);
      continue;
    }
    const doc = new CableHarness({
      serialNumber: sn,
      harnessModel: harnessModel || "",
      partNo: partNo || "",
      orderNo: orderNo || "",
      qty: quantity,
      connectorType: connectorType || "",
      cableLength: cableLength ? parseFloat(cableLength) : null,
      scenario: scenario || "",
      manufacturerName: manufacturerName || "",
      createdBy: userId,
    });
    await doc.save();
    created.push(sn);
  }
  return { created, skipped };
};

const createCableHarness = async (body, userId) => {
  const quantity = parseInt(body.qty, 10) || 1;
  if (!body.serialNumber?.trim()) {
    const e = new Error("Serial number is required");
    e.status = 400;
    throw e;
  }
  if (quantity === 1)
    return { type: "single", data: await createSingleCableHarness(body, userId) };
  const result = await createMultipleCableHarness(body, quantity, userId);
  if (result.created.length === 0) {
    const e = new Error("All serial numbers already exist");
    e.status = 409;
    e.skipped = result.skipped;
    throw e;
  }
  return { type: "batch", ...result };
};

const getAllCableHarness = async () =>
  CableHarness.find()
    .select("serialNumber harnessModel manufacturerName connectorType createdAt")
    .sort({ createdAt: -1 });

const getCableHarnessById = async (id) => {
  const ch = await CableHarness.findById(id);
  if (!ch) {
    const e = new Error("Cable Harness not found");
    e.status = 404;
    throw e;
  }
  return ch;
};

const deleteCableHarness = async (id) => {
  const ch = await CableHarness.findById(id);
  if (!ch) {
    const e = new Error("Cable Harness not found");
    e.status = 404;
    throw e;
  }
  try {
    await getUploadService().deleteDeviceFiles(ch);
  } catch (_) {
    // ignore upload cleanup errors
  }
  await ch.deleteOne();
  return ch;
};

module.exports = {
  createCableHarness,
  getAllCableHarness,
  getCableHarnessById,
  deleteCableHarness,
};
