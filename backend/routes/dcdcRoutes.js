// routes/dcdcRoutes.js
const express = require("express");
const router  = express.Router();

const DCDC           = require("../models/DCDC");
const authMiddleware = require("../middleware/authMiddleware");
const { createDCDC, buildEmptyReadings } = require("../controllers/dcdcController");

// ─────────────────────────────────────────────────────────────
// CREATE DC-DC
// ─────────────────────────────────────────────────────────────
router.post("/create", authMiddleware, createDCDC);

// ─────────────────────────────────────────────────────────────
// GET ALL DC-DC
// ─────────────────────────────────────────────────────────────
router.get("/all", authMiddleware, async (req, res) => {
  try {
    const list = await DCDC.find()
      .select("serialNumber converterModel scenario plugConnected createdAt")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET SINGLE DC-DC
// ─────────────────────────────────────────────────────────────
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const dcdc = await DCDC.findById(req.params.id);
    if (!dcdc) return res.status(404).json({ message: "DC-DC not found" });
    res.json(dcdc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// UPDATE SCENARIO
// ─────────────────────────────────────────────────────────────
router.put("/:id/scenario", authMiddleware, async (req, res) => {
  try {
    const { scenario } = req.body;
    const dcdc = await DCDC.findByIdAndUpdate(
      req.params.id,
      { scenario },
      { new: true }
    );
    if (!dcdc) return res.status(404).json({ message: "DC-DC not found" });
    res.json({ message: "Scenario updated", dcdc });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// ADD SET
// ─────────────────────────────────────────────────────────────
router.post("/:id/addset", authMiddleware, async (req, res) => {
  try {
    const dcdc = await DCDC.findById(req.params.id);
    if (!dcdc) return res.status(404).json({ message: "DC-DC not found" });

    const nextSetName = `Set${dcdc.sets.length + 1}`;
    dcdc.sets.push({ setName: nextSetName, readings: buildEmptyReadings() });
    await dcdc.save();

    res.json({ message: `${nextSetName} added`, dcdc });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// UPDATE DATA (save readings for a set)
// ─────────────────────────────────────────────────────────────
router.put("/:id/data", authMiddleware, async (req, res) => {
  try {
    const { setName, readings } = req.body;
    const dcdc = await DCDC.findById(req.params.id);
    if (!dcdc) return res.status(404).json({ message: "DC-DC not found" });

    const setIndex = dcdc.sets.findIndex((s) => s.setName === setName);
    if (setIndex === -1) return res.status(404).json({ message: `${setName} not found` });

    dcdc.sets[setIndex].readings = readings;
    dcdc.markModified("sets");
    await dcdc.save();

    res.json({ message: "Data saved successfully", dcdc });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// DELETE DC-DC
// ─────────────────────────────────────────────────────────────
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const dcdc = await DCDC.findByIdAndDelete(req.params.id);
    if (!dcdc) return res.status(404).json({ message: "DC-DC not found" });
    res.json({ message: "DC-DC deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
