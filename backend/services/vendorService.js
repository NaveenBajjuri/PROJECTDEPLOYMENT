// ============================================================
// services/vendorService.js — VENDOR BUSINESS LOGIC
// ============================================================

const Vendor = require("../models/Vendor");

const createVendor = async (data, userId) => {
  const { name, gstNo, location, mobileNo, email } = data;

  const doc = new Vendor({
    name: name.trim(),
    gstNo: gstNo.trim(),
    location: location.trim(),
    mobileNo: mobileNo.trim(),
    email: email.trim(),
    createdBy: userId,
  });

  await doc.save();
  return doc;
};

const getAllVendors = async () => {
  return Vendor.find().sort({ createdAt: -1 }).populate("createdBy", "username email");
};

const getVendorById = async (id) => {
  const vendor = await Vendor.findById(id).populate("createdBy", "username email");
  if (!vendor) {
    const err = new Error("Vendor not found");
    err.status = 404;
    throw err;
  }
  return vendor;
};

const deleteVendor = async (id) => {
  const vendor = await Vendor.findByIdAndDelete(id);
  if (!vendor) {
    const err = new Error("Vendor not found");
    err.status = 404;
    throw err;
  }
  return vendor;
};

module.exports = { createVendor, getAllVendors, getVendorById, deleteVendor };
