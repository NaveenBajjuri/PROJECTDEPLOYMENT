// ============================================================
// models/IMU.js — MONGODB IMU SCHEMA (REFACTORED)
// ============================================================
const mongoose = require("mongoose");

const imuSchema = new mongoose.Schema(
  {
    serialNumber: { type: String, required: true, unique: true, trim: true },
    sensorModel: { type: String, default: "" },
    partNo: { type: String, default: "" },
    orderNo: { type: String, default: "" },
    qty: { type: Number, default: 1 },
    scenario: { type: String, default: "" },
    manufacturerName: { type: String, default: "" },
    sets: [imuSetSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("IMU", imuSchema);
