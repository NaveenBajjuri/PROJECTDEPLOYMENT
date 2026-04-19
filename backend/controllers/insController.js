const INS = require("../models/INS");

const DEFAULT_RATES = [-90, -60, -30, -10, 0, 10, 30, 60, 90];

// ─── Build empty readings with all 10 fields ─────────────────
// FIXED: added accTemp and errCount to match the schema and upload parser
const buildEmptyReadings = () =>
  DEFAULT_RATES.map(rate => ({
    rate,
    gyroX:    null,
    gyroY:    null,
    gyroZ:    null,
    accX:     null,
    accY:     null,
    accZ:     null,
    temp:     null,
    accTemp:  null,   // ← ADDED (AT column)
    errCount: null    // ← ADDED (ERR_CNT column)
  }));


exports.createINS = async (req, res) => {
  try {
    const { serialNumber, scenario, dcdcSerialNo, dcdcConverter, partNo, orderNo, imu, qty } = req.body;

    const existing = await INS.findOne({ serialNumber: serialNumber.trim() });
    if (existing) return res.status(400).json({ message: "Already exists" });

    const newINS = new INS({
      serialNumber,
      scenario,
      dcdcSerialNo:  dcdcSerialNo  || "",
      dcdcConverter: dcdcConverter || "",
      partNo:        partNo        || "",
      orderNo:       orderNo       || "",
      imu:           imu           || "",
      qty:           qty           || 1,
      sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
      createdBy: req.user.id
    });

    await newINS.save();
    res.status(201).json(newINS);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};