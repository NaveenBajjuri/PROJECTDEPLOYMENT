
const express = require("express");
const router = express.Router();

const INS = require("../models/INS");
const authMiddleware = require("../middleware/authMiddleware");

// ✅ Import controller
const { createINS } = require("../controllers/insController");

// ── ML Service URL (injected by docker-compose via environment variable) ──
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";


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
// SAVE (UPSERT) IMPORTED SET
// Accepts { setName, readings } and adds the set if it doesn't
// exist yet, or replaces its readings if it already exists.
// This allows the frontend Import panel to persist sets to DB.
// ─────────────────────────────────────────────────────────────
router.post("/:id/saveset", authMiddleware, async (req, res) => {
  try {
    const { setName, readings } = req.body;

    if (!setName || !Array.isArray(readings)) {
      return res.status(400).json({ message: "setName and readings are required" });
    }

    const ins = await INS.findById(req.params.id);
    if (!ins) return res.status(404).json({ message: "INS not found" });

    const existingIndex = ins.sets.findIndex((s) => s.setName === setName);
    if (existingIndex !== -1) {
      // Set already exists — update its readings
      ins.sets[existingIndex].readings = readings;
    } else {
      // Set does not exist — append it
      ins.sets.push({ setName, readings });
    }

    ins.markModified("sets");
    await ins.save();

    res.json({ message: `Set "${setName}" saved successfully`, ins });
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




// ─────────────────────────────────────────────────────────────
// COMPUTE BIAS & MISALIGNMENT via PyTorch ANN (ML Service)
// POST /api/ins/:id/set/:setName/compute
//
// Accepts optional { readings } in body (from freshly imported data)
// Falls back to stored DB readings if body is absent.
// Forwards to the Python ML micro-service and returns ANN results.
// ─────────────────────────────────────────────────────────────
router.post("/:id/set/:setName/compute", authMiddleware, async (req, res) => {
  try {
    const { id, setName } = req.params;

    // Use readings from request body if provided (fresh import)
    // otherwise fall back to what's already stored in the DB.
    let readings = req.body && Array.isArray(req.body.readings) ? req.body.readings : null;

    if (!readings) {
      const ins = await INS.findById(id);
      if (!ins) return res.status(404).json({ message: "INS not found" });
      const set = ins.sets.find((s) => s.setName === setName);
      if (!set) return res.status(404).json({ message: `Set ${setName} not found` });
      if (!set.readings || set.readings.length === 0) {
        return res.status(422).json({ message: "No readings in this set — import data first." });
      }
      readings = set.readings;
    }

    if (!readings || readings.length === 0) {
      return res.status(422).json({ message: "No readings provided for ANN computation." });
    }

    // Forward to ML service
    const mlRes = await fetch(`${ML_SERVICE_URL}/predict`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ readings }),
    });

    if (!mlRes.ok) {
      const errText = await mlRes.text();
      return res.status(502).json({ message: `ML service error: ${errText}` });
    }

    const prediction = await mlRes.json();
    res.json(prediction);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────────────────────────
// BULK COMPUTE — compute ANN results for ALL sets at once
// POST /api/ins/:id/compute-all
// ─────────────────────────────────────────────────────────────
router.post("/:id/compute-all", authMiddleware, async (req, res) => {
  try {
    const ins = await INS.findById(req.params.id);
    if (!ins) return res.status(404).json({ message: "INS not found" });

    const results = [];

    for (const set of ins.sets) {
      if (!set.readings || set.readings.length === 0) {
        results.push({ setName: set.setName, skipped: true, reason: "No readings" });
        continue;
      }

      try {
        const mlRes = await fetch(`${ML_SERVICE_URL}/predict`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ readings: set.readings }),
        });

        if (!mlRes.ok) {
          const errText = await mlRes.text();
          results.push({ setName: set.setName, error: errText });
        } else {
          const prediction = await mlRes.json();
          results.push({ setName: set.setName, ...prediction });
        }
      } catch (err) {
        results.push({ setName: set.setName, error: err.message });
      }
    }

    res.json({ results });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;
