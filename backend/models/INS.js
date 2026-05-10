// ============================================================
// models/INS.js — MONGODB INS SCHEMA
// ============================================================

const mongoose = require("mongoose");

const sensorReadingSchema = new mongoose.Schema(
  {
    rate: { type: Number, required: true },
    gyroX: { type: Number, default: null },
    gyroY: { type: Number, default: null },
    gyroZ: { type: Number, default: null },
    accX: { type: Number, default: null },
    accY: { type: Number, default: null },
    accZ: { type: Number, default: null },
    temp: { type: Number, default: null },
    accTemp: { type: Number, default: null },
    errCount: { type: Number, default: null },
  },
  { _id: false }
);

// Stores computed ANN output per calibration set
const setOutputSchema = new mongoose.Schema(
  {
    setName: { type: String },
    gyroBias: { type: mongoose.Schema.Types.Mixed, default: null },
    accBias: { type: mongoose.Schema.Types.Mixed, default: null },
    gyroMisalignment: { type: mongoose.Schema.Types.Mixed, default: null },
    accMisalignment: { type: mongoose.Schema.Types.Mixed, default: null },
    method: { type: String, default: "" },
    trainingLoss: { type: Number, default: null },
    epochsTrained: { type: Number, default: null },
    usedTemperature: { type: Boolean, default: false },
    savedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// One entry per calibration save event — tracks WHO calibrated and WHEN
const calibrationHistorySchema = new mongoose.Schema(
  {
    calibratedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    calibratedByName: { type: String, default: "" },
    calibratedAt: { type: Date, default: Date.now },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const setSchema = new mongoose.Schema(
  {
    setName: { type: String, required: true },
    files: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
      set: (v) => {
        if (Array.isArray(v)) return {};
        if (v && typeof v === "object") return v;
        return {};
      },
    },
    filePath: { type: String, default: null },
    fileName: { type: String, default: null },
    uploadedAt: { type: Date, default: null },
    readings: [sensorReadingSchema],
  },
  { _id: false }
);

const insSchema = new mongoose.Schema(
  {
    serialNumber: { type: String, required: true, unique: true, trim: true },
    scenario: { type: String, default: "" },
    dcdcSerialNo: { type: String, default: "" },
    dcdcConverter: { type: String, default: "" },
    partNo: { type: String, default: "" },
    orderNo: { type: String, default: "" },
    qty: { type: Number, default: 1 },
    imu: { type: String, default: "" },
    sets: [setSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Calibration history — one entry per save event
    calibrationHistory: [calibrationHistorySchema],
    // Saved ANN output data per set
    savedOutputData: [setOutputSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("INS", insSchema);
