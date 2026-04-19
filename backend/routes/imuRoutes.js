// routes/imuRoutes.js
const express = require("express");
const router  = express.Router();

const IMU            = require("../models/IMU");
const authMiddleware = require("../middleware/authMiddleware");
const { createIMU, buildEmptyReadings } = require("../controllers/imuController");

// CREATE
router.post("/create", authMiddleware, createIMU);

// GET ALL
router.get("/all", authMiddleware, async (req, res) => {
  try {
    const list = await IMU.find()
      .select("serialNumber sensorModel scenario createdAt")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET SINGLE
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const imu = await IMU.findById(req.params.id);
    if (!imu) return res.status(404).json({ message: "IMU not found" });
    res.json(imu);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE SCENARIO
router.put("/:id/scenario", authMiddleware, async (req, res) => {
  try {
    const { scenario } = req.body;
    const imu = await IMU.findByIdAndUpdate(req.params.id, { scenario }, { new: true });
    if (!imu) return res.status(404).json({ message: "IMU not found" });
    res.json({ message: "Scenario updated", imu });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADD SET
router.post("/:id/addset", authMiddleware, async (req, res) => {
  try {
    const imu = await IMU.findById(req.params.id);
    if (!imu) return res.status(404).json({ message: "IMU not found" });
    const nextSetName = `Set${imu.sets.length + 1}`;
    imu.sets.push({ setName: nextSetName, readings: buildEmptyReadings() });
    await imu.save();
    res.json({ message: `${nextSetName} added`, imu });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// SAVE READINGS
router.put("/:id/data", authMiddleware, async (req, res) => {
  try {
    const { setName, readings } = req.body;
    const imu = await IMU.findById(req.params.id);
    if (!imu) return res.status(404).json({ message: "IMU not found" });
    const setIndex = imu.sets.findIndex((s) => s.setName === setName);
    if (setIndex === -1) return res.status(404).json({ message: `${setName} not found` });
    imu.sets[setIndex].readings = readings;
    imu.markModified("sets");
    await imu.save();
    res.json({ message: "Data saved successfully", imu });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE IMU
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const imu = await IMU.findByIdAndDelete(req.params.id);
    if (!imu) return res.status(404).json({ message: "IMU not found" });
    res.json({ message: "IMU deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
