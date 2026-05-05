// ============================================================
// models/DCDC.js — MONGODB DC-DC SCHEMA
// Defines the shape of a DC-DC Converter document in MongoDB
// ============================================================

const mongoose = require("mongoose");

// ─── DCDC MEASUREMENT READING SCHEMA ─────────────────────────
// One reading = one row in the data table (one test point)
// Columns: Vin | Vout | Iin | Iout | Efficiency | Temp | Ripple | Load | Freq | ERR_CNT
const dcdcReadingSchema = new mongoose.Schema({
  testPoint:   { type: Number, required: true }, // Test point index / identifier
  vin:         { type: Number, default: null },  // Input Voltage (V)
  vout:        { type: Number, default: null },  // Output Voltage (V)
  iin:         { type: Number, default: null },  // Input Current (A)
  iout:        { type: Number, default: null },  // Output Current (A)
  efficiency:  { type: Number, default: null },  // Efficiency (%)
  temp:        { type: Number, default: null },  // Temperature (°C)
  ripple:      { type: Number, default: null },  // Output Ripple (mV)
  load:        { type: Number, default: null },  // Load (%)
  freq:        { type: Number, default: null },  // Switching Frequency (kHz)
  errCount:    { type: Number, default: null }   // Error Count
}, { _id: false });

// ─── SET SCHEMA ───────────────────────────────────────────────
const dcdcSetSchema = new mongoose.Schema({
  setName: { type: String, required: true },
  readings: [dcdcReadingSchema]
}, { _id: false });

// ─── MAIN DCDC SCHEMA ─────────────────────────────────────────
const dcdcSchema = new mongoose.Schema(
  {
    serialNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    converterModel: { type: String, default: "" }, // Converter model name
    partNo:         { type: String, default: "" }, // Part number
    orderNo:        { type: String, default: "" }, // Order number
    qty:            { type: Number, default: 1  }, // Quantity
    plugConnected:  { type: Boolean, default: false }, // Plug status
    scenario:         { type: String, default: "" }, // Test scenario description
    manufacturerName: { type: String, default: "" }, // Manufacturer name

    sets: [dcdcSetSchema],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("DCDC", dcdcSchema);
