// controllers/dcdcController.js
const DCDC = require("../models/DCDC");

const DEFAULT_TEST_POINTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const buildEmptyReadings = () =>
  DEFAULT_TEST_POINTS.map((tp) => ({
    testPoint: tp,
    vin:        null,
    vout:       null,
    iin:        null,
    iout:       null,
    efficiency: null,
    temp:       null,
    ripple:     null,
    load:       null,
    freq:       null,
    errCount:   null
  }));

exports.createDCDC = async (req, res) => {
  try {
    const {
      serialNumber, converterModel, partNo, orderNo,
      qty, plugConnected, scenario, manufacturerName
    } = req.body;

    if (!serialNumber?.trim()) {
      return res.status(400).json({ message: "Serial number is required" });
    }

    const quantity = parseInt(qty, 10) || 1;

    if (quantity === 1) {
      // Single unit — original behaviour
      const existing = await DCDC.findOne({ serialNumber: serialNumber.trim() });
      if (existing) {
        return res.status(400).json({ message: "DC-DC with this serial number already exists" });
      }

      const newDCDC = new DCDC({
        serialNumber:   serialNumber.trim(),
        converterModel: converterModel  || "",
        partNo:         partNo          || "",
        orderNo:        orderNo         || "",
        qty:            1,
        plugConnected:  plugConnected   || false,
        scenario:         scenario          || "",
        manufacturerName: manufacturerName   || "",
        sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
        createdBy: req.user.id
      });

      await newDCDC.save();
      return res.status(201).json(newDCDC);
    }

    // Multiple units — create qty units with suffixed serial numbers
    // e.g. base "SN-DC" with qty=3 creates SN-DC-1, SN-DC-2, SN-DC-3
    const created = [];
    const skipped = [];

    for (let i = 1; i <= quantity; i++) {
      const sn = `${serialNumber.trim()}-${i}`;
      const existing = await DCDC.findOne({ serialNumber: sn });
      if (existing) {
        skipped.push(sn);
        continue;
      }
      const newDCDC = new DCDC({
        serialNumber:   sn,
        converterModel: converterModel  || "",
        partNo:         partNo          || "",
        orderNo:        orderNo         || "",
        qty:            quantity,
        plugConnected:  plugConnected   || false,
        scenario:         scenario          || "",
        manufacturerName: manufacturerName   || "",
        sets: [{ setName: "Set1", readings: buildEmptyReadings() }],
        createdBy: req.user.id
      });
      await newDCDC.save();
      created.push(sn);
    }

    if (created.length === 0) {
      return res.status(409).json({ message: "All serial numbers already exist", skipped });
    }

    return res.status(201).json({
      message: `${created.length} DC-DC unit(s) created successfully`,
      created,
      skipped,
      count: created.length
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.buildEmptyReadings = buildEmptyReadings;
