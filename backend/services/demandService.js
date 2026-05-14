// ============================================================
// services/demandService.js — DEMAND BUSINESS LOGIC
// ============================================================

const Demand = require("../models/Demand");

const createDemand = async (data, userId) => {
  // Count existing demands to auto-generate label
  const count = await Demand.countDocuments();
  const label = `Demand${count + 1}`;

  const doc = new Demand({
    label,
    items: data.items.trim(),
    vendor: data.vendor.trim(),
    who: data.who.trim(),
    date: data.date.trim(),
    status: "procurement",
    createdBy: userId,
  });

  await doc.save();
  return doc;
};

const getAllDemands = async () => {
  return Demand.find().sort({ createdAt: -1 }).populate("createdBy", "username email");
};

const getDemandById = async (id) => {
  const demand = await Demand.findById(id).populate("createdBy", "username email");
  if (!demand) {
    const err = new Error("Demand not found");
    err.status = 404;
    throw err;
  }
  return demand;
};

const markCompleted = async (id) => {
  const demand = await Demand.findByIdAndUpdate(id, { status: "completed" }, { new: true });
  if (!demand) {
    const err = new Error("Demand not found");
    err.status = 404;
    throw err;
  }
  return demand;
};

const deleteDemand = async (id) => {
  const demand = await Demand.findByIdAndDelete(id);
  if (!demand) {
    const err = new Error("Demand not found");
    err.status = 404;
    throw err;
  }
  return demand;
};

module.exports = { createDemand, getAllDemands, getDemandById, markCompleted, deleteDemand };
