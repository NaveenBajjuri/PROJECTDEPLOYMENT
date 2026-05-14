// ============================================================
// server.js — MAIN ENTRY POINT
// ============================================================

require("dotenv").config();
const env = require("./config/env");

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const requestLogger = require("./middleware/requestLogger");
const errorHandler = require("./middleware/errorHandler");
const { createSuperAdmin } = require("./scripts/createSuperAdmin");
const { UPLOAD_ROOT } = require("./services/storageService");

const userRoutes = require("./routes/userRoutes");
const insRoutes = require("./routes/insRoutes");
const profileRoutes = require("./routes/profileRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const dcdcRoutes = require("./routes/dcdcRoutes");
const imuRoutes = require("./routes/imuRoutes");
const cableHarnessRoutes = require("./routes/cableHarnessRoutes");
const superAdminRoutes = require("./routes/superAdminRoutes");
const vendorRoutes = require("./routes/vendorRoutes");
const demandRoutes = require("./routes/demandRoutes");

const app = express();

(async () => {
  await connectDB();
  await createSuperAdmin();
})();

// ─── CORS ─────────────────────────────────────────────────────
// In Docker/DRDO: nginx is the only caller → origin is null/same
// In dev: allow all origins so npm start works without config
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // same-origin / curl
      if (env.NODE_ENV === "development") return callback(null, true); // dev: allow all
      if (env.CORS_ORIGINS.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// JSON body limit — multer handles multipart separately
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// ─── Timeout: 30 min for uploads, 30 s for everything else ───
app.use((req, res, next) => {
  const isUpload =
    req.path.includes("/upload") || req.path.includes("/folder") || req.path.includes("/batch");
  res.setTimeout(isUpload ? 30 * 60 * 1000 : 30 * 1000, () => {
    res.status(408).json({ message: "Request timeout." });
  });
  next();
});

app.use(requestLogger);

// ─── Serve uploaded calibration files statically ──────────────
// GET /uploads/ins/INS001/set1/gx.txt → streams from Docker volume
app.use(
  "/uploads",
  express.static(UPLOAD_ROOT, {
    index: false,
    maxAge: env.NODE_ENV === "production" ? "1d" : 0,
  })
);

// ─── API routes ───────────────────────────────────────────────
app.use("/api/users", userRoutes);
app.use("/api/ins", insRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/dcdc", dcdcRoutes);
app.use("/api/imu", imuRoutes);
app.use("/api/cable-harness", cableHarnessRoutes);
app.use("/api/superadmin", superAdminRoutes);
app.use("/api/vendor", vendorRoutes);
app.use("/api/demands", demandRoutes);

// ─── Health check ─────────────────────────────────────────────
app.get("/health", (_req, res) =>
  res.json({
    status: "ok",
    environment: env.NODE_ENV,
    uptime: Math.floor(process.uptime()),
    uploadRoot: UPLOAD_ROOT,
    timestamp: new Date().toISOString(),
  })
);

app.get("/", (_req, res) => res.send("✅ INS Navigation System API is running"));

app.use(errorHandler);

// ─── Listen on 0.0.0.0 — required for Docker and intranet ────
const server = app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${env.PORT} [${env.NODE_ENV}]`);
  console.log(`📁 Upload storage: ${UPLOAD_ROOT}`);
  console.log(`🌐 CORS origins: ${env.CORS_ORIGINS.join(", ")}`);
});

// ─── Graceful shutdown (docker stop / systemctl stop / Ctrl+C) ─
const shutdown = (sig) => {
  console.log(`\n${sig} — shutting down...`);
  server.close(() => {
    console.log("✅ Server closed");
    process.exit(0);
  });
  setTimeout(() => {
    console.error("⚠️ Force exit");
    process.exit(1);
  }, 60_000);
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
