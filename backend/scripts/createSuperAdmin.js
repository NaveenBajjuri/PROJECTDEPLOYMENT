// ============================================================
// scripts/createSuperAdmin.js — SUPERADMIN SEED SCRIPT
// ============================================================
// Called automatically on server startup (after DB connects).
// Checks if a SuperAdmin already exists — if not, creates one
// using credentials from environment variables.
//
// REQUIRED .env variables:
//   SUPERADMIN_USERNAME — login username  (default: superadmin)
//   SUPERADMIN_EMAIL    — email address   (default: superadmin@rci.drdo.in)
//   SUPERADMIN_PASSWORD — strong password (REQUIRED — skips if missing)
//   SUPERADMIN_MOBILE   — 10-digit mobile (default: 9000000000)
//
// SuperAdmin is ONLY created via this script.
// It is NEVER creatable through public registration or admin APIs.
// Credentials live only in .env — no hardcoded values.
// ============================================================

const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { BCRYPT_SALT_ROUNDS } = require("../constants");
const env = require("../config/env");

const createSuperAdmin = async () => {
  try {
    const { SUPERADMIN_USERNAME, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD, SUPERADMIN_MOBILE } = env;

    if (!SUPERADMIN_PASSWORD) {
      console.warn("⚠️  SUPERADMIN_PASSWORD not set in .env — skipping SuperAdmin seed.");
      return;
    }

    // Idempotency check — do not create duplicates
    const existing = await User.findOne({ role: "SuperAdmin" });
    if (existing) {
      console.log("✅ SuperAdmin already exists — seed skipped.");
      return;
    }

    const hashedPassword = await bcrypt.hash(SUPERADMIN_PASSWORD, BCRYPT_SALT_ROUNDS);

    await User.create({
      username: SUPERADMIN_USERNAME,
      email: SUPERADMIN_EMAIL,
      password: hashedPassword,
      mobile: SUPERADMIN_MOBILE,
      role: "SuperAdmin",
      status: "approved", // SuperAdmin is always pre-approved
      fullName: "Super Administrator",
    });

    console.log(`🚀 SuperAdmin created — username: ${SUPERADMIN_USERNAME}`);
  } catch (err) {
    console.error("❌ SuperAdmin seed error:", err.message);
  }
};

module.exports = { createSuperAdmin };
