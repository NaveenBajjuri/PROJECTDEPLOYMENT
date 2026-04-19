
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

// ✅ Import controller functions
const { registerUser, loginUser } = require("../controllers/userController");


// ─────────────────────────────────────────────────────────────
// PUBLIC ROUTES
// ─────────────────────────────────────────────────────────────

// REGISTER
router.post("/register", registerUser);

// LOGIN
router.post("/login", loginUser);


// ─────────────────────────────────────────────────────────────
// ADMIN ROUTES (PROTECTED)
// ─────────────────────────────────────────────────────────────

// GET pending users
router.get("/pending", authMiddleware, async (req, res) => {
  if (req.user.role !== "Admin")
    return res.status(403).json({ message: "Access denied. Admin only." });

  const users = await User.find({ status: "pending" }).select("-password");
  res.json(users);
});


// APPROVE USER
router.put("/approve/:id", authMiddleware, async (req, res) => {
  if (req.user.role !== "Admin")
    return res.status(403).json({ message: "Access denied. Admin only." });

  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: "approved" },
      { new: true }
    );

    if (!user)
      return res.status(404).json({ message: "User not found" });

    res.json({ message: "User approved successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// REJECT USER
router.put("/reject/:id", authMiddleware, async (req, res) => {
  if (req.user.role !== "Admin")
    return res.status(403).json({ message: "Access denied. Admin only." });

  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: "rejected" },
      { new: true }
    );

    if (!user)
      return res.status(404).json({ message: "User not found" });

    res.json({ message: "User rejected successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// GET ALL USERS
router.get("/", authMiddleware, async (req, res) => {
  if (req.user.role !== "Admin")
    return res.status(403).json({ message: "Access denied. Admin only." });

  const users = await User.find().select("-password");
  res.json(users);
});


// CHANGE USER ROLE
router.put("/change-role/:id", authMiddleware, async (req, res) => {
  if (req.user.role !== "Admin")
    return res.status(403).json({ message: "Access denied. Admin only." });

  const { role } = req.body;
  const allowedRoles = ["Admin", "Technician", "Scientist", "Student", "Lab Manager", "Operator"];

  if (!allowedRoles.includes(role))
    return res.status(400).json({ message: "Invalid role" });

  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );

    if (!user)
      return res.status(404).json({ message: "User not found" });

    res.json({ message: `Role updated to ${role}` });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;