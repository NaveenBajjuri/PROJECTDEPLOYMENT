// ============================================================
// models/User.js — MONGODB USER SCHEMA
// MongoDB User schema
// ============================================================

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 4,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true, // Stored as bcrypt hash, NEVER plain text
    },

    mobile: {
      type: String,
      required: true,
      match: /^[0-9]{10}$/,
    },

    role: {
      type: String,
      required: true,
      // SuperAdmin added — only created via seed script, never via public registration
      enum: [
        "SuperAdmin",
        "Admin",
        "Technician",
        "Scientist",
        "Student",
        "Lab Manager",
        "Operator",
      ],
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    // Full name — optional display name, set from profile page
    fullName: {
      type: String,
      default: "",
      trim: true,
    },

    // Profile photo stored as a base64 data URL string
    // e.g. "data:image/jpeg;base64,/9j/4AAQ..."
    // Stored directly in MongoDB — no separate file server needed.
    profilePhoto: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
