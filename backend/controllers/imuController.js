// controllers/imuController.js
const IMU = require("../models/IMU");

const DEFAULT_TEST_POINTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const buildEmptyReadings = () =>
  DEFAULT_TEST_POINTS.map((tp) => ({
    testPoint: tp,
    accelX: null, accelY: null, accelZ: null,
    gyroX:  null, gyroY:  null, gyroZ:  null,
    magX:   null, magY:   null, magZ:   null,
    errCount: null
  }));

const createIMU = async (req, res) => {
  try {
    const {
      serialNumber, sensorModel, partNo, orderNo,
      qty, scenario, manufacturerName
    } = req.body;

    if (!serialNumber?.trim()) {
      return res.status(400).json({ message: "Serial number is required" });
    }

    const quantity = parseInt(qty, 10) || 1;

    if (quantity === 1) {
      // Single unit — original behaviour
      const existing = await IMU.findOne({ serialNumber: serialNumber.trim() });
      if (existing) {
        return res.status(409).json({ message: "Serial number already exists" });
      }

      const imu = new IMU({
        serialNumber: serialNumber.trim(),
        sensorModel:  sensorModel?.trim() || "",
        partNo:       partNo?.trim()       || "",
        orderNo:      orderNo?.trim()      || "",
        qty:          1,
        scenario:         scenario?.trim()         || "",
        manufacturerName: manufacturerName?.trim()  || "",
        sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
        createdBy: req.user?.id
      });

      await imu.save();
      return res.status(201).json({ message: "IMU created successfully", imu, created: 1 });
    }

    // Multiple units — create qty units with suffixed serial numbers
    // e.g. base "SN-IMU" with qty=3 creates SN-IMU-1, SN-IMU-2, SN-IMU-3
    const created = [];
    const skipped = [];

    for (let i = 1; i <= quantity; i++) {
      const sn = `${serialNumber.trim()}-${i}`;
      const existing = await IMU.findOne({ serialNumber: sn });
      if (existing) {
        skipped.push(sn);
        continue;
      }
      const imu = new IMU({
        serialNumber: sn,
        sensorModel:  sensorModel?.trim() || "",
        partNo:       partNo?.trim()       || "",
        orderNo:      orderNo?.trim()      || "",
        qty:          quantity,
        scenario:         scenario?.trim()         || "",
        manufacturerName: manufacturerName?.trim()  || "",
        sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
        createdBy: req.user?.id
      });
      await imu.save();
      created.push(sn);
    }

    if (created.length === 0) {
      return res.status(409).json({ message: "All serial numbers already exist", skipped });
    }

    return res.status(201).json({
      message: `${created.length} IMU unit(s) created successfully`,
      created,
      skipped,
      count: created.length
    });

  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Serial number already exists" });
    }
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createIMU, buildEmptyReadings };
