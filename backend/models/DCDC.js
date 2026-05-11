// ============================================================
// models/DCDC.js — MONGODB DC-DC SCHEMA (REFACTORED)
// ============================================================
const mongoose = require("mongoose");

const dcdcSchema = new mongoose.Schema(
  {
    serialNumber: { type: String, required: true, unique: true, trim: true },
    converterModel: { type: String, default: "" },
    partNo: { type: String, default: "" },
    orderNo: { type: String, default: "" },
    qty: { type: Number, default: 1 },
    plugConnected: { type: Boolean, default: false },
    scenario: { type: String, default: "" },
    manufacturerName: { type: String, default: "" },
    sets: [dcdcSetSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DCDC", dcdcSchema);
