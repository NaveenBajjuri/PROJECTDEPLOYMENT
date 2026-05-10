// ============================================================
// models/DCDC.js — MONGODB DC-DC SCHEMA (REFACTORED)
// ============================================================
const mongoose = require("mongoose");

const dcdcReadingSchema = new mongoose.Schema(
  {
    testPoint: { type: Number, required: true },
    vin: { type: Number, default: null },
    vout: { type: Number, default: null },
    iin: { type: Number, default: null },
    iout: { type: Number, default: null },
    efficiency: { type: Number, default: null },
    temp: { type: Number, default: null },
    ripple: { type: Number, default: null },
    load: { type: Number, default: null },
    freq: { type: Number, default: null },
    errCount: { type: Number, default: null },
  },
  { _id: false }
);

const dcdcSetSchema = new mongoose.Schema(
  {
    setName: { type: String, required: true },
    readings: [dcdcReadingSchema],
  },
  { _id: false }
);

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
