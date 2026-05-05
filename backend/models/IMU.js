// ============================================================
// models/IMU.js — MONGODB IMU SCHEMA
// ============================================================

const mongoose = require("mongoose");

const imuReadingSchema = new mongoose.Schema({
  testPoint:  { type: Number, required: true },
  accelX:     { type: Number, default: null },
  accelY:     { type: Number, default: null },
  accelZ:     { type: Number, default: null },
  gyroX:      { type: Number, default: null },
  gyroY:      { type: Number, default: null },
  gyroZ:      { type: Number, default: null },
  magX:       { type: Number, default: null },
  magY:       { type: Number, default: null },
  magZ:       { type: Number, default: null },
  errCount:   { type: Number, default: null }
}, { _id: false });

const imuSetSchema = new mongoose.Schema({
  setName:  { type: String, required: true },
  readings: [imuReadingSchema]
}, { _id: false });

const imuSchema = new mongoose.Schema(
  {
    serialNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    sensorModel:  { type: String, default: "" },
    partNo:       { type: String, default: "" },
    orderNo:      { type: String, default: "" },
    qty:          { type: Number, default: 1  },
    scenario:         { type: String, default: "" },
    manufacturerName: { type: String, default: "" }, // Manufacturer name

    sets: [imuSetSchema],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("IMU", imuSchema);
