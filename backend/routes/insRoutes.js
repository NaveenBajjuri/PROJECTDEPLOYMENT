
const express = require("express");
const router = express.Router();

const INS = require("../models/INS");
const authMiddleware = require("../middleware/authMiddleware");

// ✅ Import controller
const { createINS } = require("../controllers/insController");


// DEFAULT RATES
const DEFAULT_RATES = [-90, -60, -30, -10, 0, 10, 30, 60, 90];

// Helper
const buildEmptyReadings = () =>
  DEFAULT_RATES.map((rate) => ({
    rate,
    gyroX: null, gyroY: null, gyroZ: null,
    accX: null, accY: null, accZ: null,
    temp: null
  }));


// ─────────────────────────────────────────────────────────────
// CREATE INS (CONTROLLER USED)
// ─────────────────────────────────────────────────────────────
router.post("/create", authMiddleware, createINS);


// ─────────────────────────────────────────────────────────────
// GET ALL INS
// ─────────────────────────────────────────────────────────────
router.get("/all", authMiddleware, async (req, res) => {
  try {
    const insList = await INS.find()
      .select("serialNumber scenario createdAt")
      .sort({ createdAt: -1 });

    res.json(insList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// GET SINGLE INS
// ─────────────────────────────────────────────────────────────
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const ins = await INS.findById(req.params.id);

    if (!ins) {
      return res.status(404).json({ message: "INS not found" });
    }

    res.json(ins);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// UPDATE SCENARIO
// ─────────────────────────────────────────────────────────────
router.put("/:id/scenario", authMiddleware, async (req, res) => {
  try {
    const { scenario } = req.body;

    const ins = await INS.findByIdAndUpdate(
      req.params.id,
      { scenario },
      { new: true }
    );

    if (!ins) return res.status(404).json({ message: "INS not found" });

    res.json({ message: "Scenario updated", ins });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// ADD SET
// ─────────────────────────────────────────────────────────────
router.post("/:id/addset", authMiddleware, async (req, res) => {
  try {
    const ins = await INS.findById(req.params.id);
    if (!ins) return res.status(404).json({ message: "INS not found" });

    const nextSetName = `Set${ins.sets.length + 1}`;

    ins.sets.push({
      setName: nextSetName,
      readings: buildEmptyReadings()
    });

    await ins.save();

    res.json({ message: `${nextSetName} added`, ins });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// UPDATE DATA
// ─────────────────────────────────────────────────────────────
router.put("/:id/data", authMiddleware, async (req, res) => {
  try {
    const { setName, readings } = req.body;

    const ins = await INS.findById(req.params.id);
    if (!ins) return res.status(404).json({ message: "INS not found" });

    const setIndex = ins.sets.findIndex((s) => s.setName === setName);
    if (setIndex === -1) {
      return res.status(404).json({ message: `${setName} not found` });
    }

    ins.sets[setIndex].readings = readings;
    ins.markModified("sets");

    await ins.save();

    res.json({ message: "Data saved successfully", ins });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// DELETE INS
// ─────────────────────────────────────────────────────────────
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const ins = await INS.findByIdAndDelete(req.params.id);

    if (!ins) return res.status(404).json({ message: "INS not found" });

    res.json({ message: "INS deleted successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;