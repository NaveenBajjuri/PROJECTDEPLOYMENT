// ============================================================
// server.js — MAIN ENTRY POINT OF THE BACKEND
// UPDATED: Added DC-DC routes
// ============================================================

require("dotenv").config();

const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");

const app = express();

// ─── MIDDLEWARE ───────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "2mb" }));

// ─── MONGODB CONNECTION ───────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Error:", err));

// ─── ROUTES ──────────────────────────────────────────────────
const userRoutes       = require("./routes/userRoutes");
const insRoutes        = require("./routes/insRoutes");
const profileRoutes    = require("./routes/profileRoutes");
const uploadRoutes     = require("./routes/uploadRoutes");
const dcdcRoutes       = require("./routes/dcdcRoutes");
const dcdcUploadRoutes = require("./routes/dcdcUploadRoutes");
const imuRoutes        = require("./routes/imuRoutes");
const imuUploadRoutes  = require("./routes/imuUploadRoutes");

app.use("/api/users",       userRoutes);
app.use("/api/ins",         insRoutes);
app.use("/api/profile",     profileRoutes);
app.use("/api/upload",      uploadRoutes);
app.use("/api/dcdc",        dcdcRoutes);        // DC-DC CRUD
app.use("/api/dcdc-upload", dcdcUploadRoutes);  // DC-DC file uploads
app.use("/api/imu",         imuRoutes);         // IMU CRUD
app.use("/api/imu-upload",  imuUploadRoutes);   // IMU file uploads

// ─── TEST ROUTE ───────────────────────────────────────────────
app.get("/", (req, res) => {
  res.send("✅ INS Server is running");
});

// ─── START SERVER ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
