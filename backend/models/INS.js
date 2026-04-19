// ============================================================
// models/INS.js — MONGODB INS SCHEMA
// Defines the shape of an INS device document in MongoDB
// ============================================================

const mongoose = require("mongoose");

// ─── SENSOR READING SCHEMA ────────────────────────────────────
// One reading = one row in the data table (one angle rate)
// Column order: Rate | GX | GY | GZ | AX | AY | AZ | GT | AT | ERR_CNT
const sensorReadingSchema = new mongoose.Schema({
  rate: {
    type: Number,
    required: true
    // The calibration angle: -90, -60, -30, -10, 0, 10, 30, 60, 90
  },
  gyroX:    { type: Number, default: null }, // Gyroscope X-axis reading
  gyroY:    { type: Number, default: null }, // Gyroscope Y-axis reading
  gyroZ:    { type: Number, default: null }, // Gyroscope Z-axis reading
  accX:     { type: Number, default: null }, // Accelerometer X-axis reading
  accY:     { type: Number, default: null }, // Accelerometer Y-axis reading
  accZ:     { type: Number, default: null }, // Accelerometer Z-axis reading
  temp:     { type: Number, default: null }, // Gyro Temperature (GT)
  accTemp:  { type: Number, default: null }, // Accelerometer Temperature (AT)  ← ADDED
  errCount: { type: Number, default: null }  // Error Count (ERR_CNT)           ← ADDED
}, { _id: false }); // _id: false = no separate _id for each row (saves space)


// ─── SET SCHEMA ───────────────────────────────────────────────
// One "Set" = one complete test run with all 9 angle readings
const setSchema = new mongoose.Schema({
  setName: {
    type: String,
    required: true
    // e.g. "Set1", "Set2", "Set3"
  },
  readings: [sensorReadingSchema]
  // Array of readings (one per calibration angle)
}, { _id: false });


// ─── MAIN INS SCHEMA ─────────────────────────────────────────
const insSchema = new mongoose.Schema(
  {
    serialNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
      // e.g. "SN-1", "SN-2" etc. — entered by user, NOT hardcoded
    },

    scenario: {
      type: String,
      default: ""
    },

    // DC-DC Converter details (from notebook)
    dcdcSerialNo:  { type: String, default: "" }, // DC-DC Serial number  ← ADDED
    dcdcConverter: { type: String, default: "" }, // Converter model name
    partNo:        { type: String, default: "" }, // Part number
    orderNo:       { type: String, default: "" }, // Order number
    qty:           { type: Number, default: 1  }, // Quantity

    // IMU selection (from notebook: 3013, 3017, 3015)
    imu: { type: String, default: "" },

    sets: [setSchema],
    // Array of test sets — Set1, Set2, Set3...
    // Each set has rows of sensor readings

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
      // Reference to the User who created this INS record
    }
  },
  {
    timestamps: true // Auto adds createdAt and updatedAt
  }
);

module.exports = mongoose.model("INS", insSchema);