// ============================================================
// models/CableHarness.js — MONGODB CABLE HARNESS SCHEMA
// ============================================================
const mongoose = require("mongoose");

const cableHarnessSchema = new mongoose.Schema(
  {
    serialNumber: { type: String, required: true, unique: true, trim: true },
    harnessModel: { type: String, default: "" },
    partNo: { type: String, default: "" },
    orderNo: { type: String, default: "" },
    qty: { type: Number, default: 1 },
    connectorType: { type: String, default: "" },
    cableLength: { type: Number, default: null },       // length in meters
    scenario: { type: String, default: "" },
    manufacturerName: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CableHarness", cableHarnessSchema);
