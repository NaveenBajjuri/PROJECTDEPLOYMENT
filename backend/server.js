// ============================================================
// server.js — MAIN ENTRY POINT OF THE BACKEND
// UPDATED: Added uploadRoutes for PDF/DOCX file parsing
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

// 2MB limit for JSON (covers base64 photo uploads in profile)
// NOTE: File uploads go through multer (multipart), NOT this JSON parser,
// so this limit does NOT affect PDF/DOCX uploads.
app.use(express.json({ limit: "2mb" }));

// ─── MONGODB CONNECTION ───────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("❌ MongoDB Error:", err));

// ─── ROUTES ──────────────────────────────────────────────────
const userRoutes   = require("./routes/userRoutes");
const insRoutes    = require("./routes/insRoutes");
const profileRoutes = require("./routes/profileRoutes");
const uploadRoutes  = require("./routes/uploadRoutes");

app.use("/api/users",   userRoutes);
app.use("/api/ins",     insRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/upload",  uploadRoutes);  // NEW: file upload parsing

// ─── TEST ROUTE ───────────────────────────────────────────────
app.get("/", (req, res) => {
  res.send("✅ INS Server is running");
});

// ─── START SERVER ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
