// ============================================================
// validations/schemas.js — JOI REQUEST VALIDATION SCHEMAS
// Centralizes all input validation rules for the backend API
// Usage: validate(schemas.loginSchema) as Express middleware
// ============================================================

const Joi = require("joi");
const { REGISTERABLE_ROLES, ADMIN_ASSIGNABLE_ROLES } = require("../constants");

// ─── Auth Schemas ─────────────────────────────────────────────
const loginSchema = Joi.object({
  username: Joi.string().min(4).max(50).required().messages({
    "string.min": "Username must be at least 4 characters",
    "any.required": "Username is required",
  }),
  password: Joi.string().min(6).required().messages({
    "any.required": "Password is required",
  }),
});

const registerSchema = Joi.object({
  username: Joi.string().min(4).max(50).required(),
  email: Joi.string()
    .email({ tlds: { allow: false } })
    .required(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      "string.pattern.base": "Password must have uppercase, lowercase, number & special character",
    }),
  confirmPassword: Joi.string().valid(Joi.ref("password")).required().messages({
    "any.only": "Passwords do not match",
  }),
  mobile: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .required()
    .messages({
      "string.pattern.base": "Mobile must be exactly 10 digits",
    }),
  role: Joi.string()
    .valid(...REGISTERABLE_ROLES)
    .required(),
});

// ─── INS Schemas ──────────────────────────────────────────────
const createINSSchema = Joi.object({
  serialNumber: Joi.string().trim().min(1).required().messages({
    "any.required": "Serial number is required",
  }),
  scenario: Joi.string().allow("").optional(),
  dcdcSerialNo: Joi.string().allow("").optional(),
  dcdcConverter: Joi.string().allow("").optional(),
  partNo: Joi.string().allow("").optional(),
  orderNo: Joi.string().allow("").optional(),
  imu: Joi.string().allow("").optional(),
  qty: Joi.number().integer().min(1).optional(),
});

const updateScenarioSchema = Joi.object({
  scenario: Joi.string().allow("").optional(),
});

const updateDataSchema = Joi.object({
  setName: Joi.string().required(),
  readings: Joi.array().items(Joi.object()).required(),
});

const saveSetSchema = Joi.object({
  setName: Joi.string().required(),
  readings: Joi.array().items(Joi.object()).required(),
});

// ─── DC-DC Schemas ────────────────────────────────────────────
const createDCDCSchema = Joi.object({
  serialNumber: Joi.string().trim().min(1).required(),
  converterModel: Joi.string().allow("").optional(),
  partNo: Joi.string().allow("").optional(),
  orderNo: Joi.string().allow("").optional(),
  qty: Joi.number().integer().min(1).optional(),
  plugConnected: Joi.boolean().optional(),
  scenario: Joi.string().allow("").optional(),
  manufacturerName: Joi.string().allow("").optional(),
});

// ─── Cable Harness Schemas ────────────────────────────────────
const createCableHarnessSchema = Joi.object({
  serialNumber: Joi.string().trim().min(1).required(),
  harnessModel: Joi.string().allow("").optional(),
  partNo: Joi.string().allow("").optional(),
  orderNo: Joi.string().allow("").optional(),
  qty: Joi.number().integer().min(1).optional(),
  connectorType: Joi.string().allow("").optional(),
  cableLength: Joi.number().min(0).optional().allow(null),
  scenario: Joi.string().allow("").optional(),
  manufacturerName: Joi.string().allow("").optional(),
});

// ─── IMU Schemas ──────────────────────────────────────────────
const createIMUSchema = Joi.object({
  serialNumber: Joi.string().trim().min(1).required(),
  sensorModel: Joi.string().allow("").optional(),
  partNo: Joi.string().allow("").optional(),
  orderNo: Joi.string().allow("").optional(),
  qty: Joi.number().integer().min(1).optional(),
  scenario: Joi.string().allow("").optional(),
  manufacturerName: Joi.string().allow("").optional(),
});

// ─── Profile Schemas ──────────────────────────────────────────
const updateProfileSchema = Joi.object({
  fullName: Joi.string().max(100).allow("").optional(),
  mobile: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .allow("")
    .optional()
    .messages({
      "string.pattern.base": "Mobile must be exactly 10 digits",
    }),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .required()
    .messages({
      "string.pattern.base":
        "New password must have uppercase, lowercase, number & special character",
    }),
  confirmNewPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
    "any.only": "New passwords do not match",
  }),
});

// ─── Role Schema ──────────────────────────────────────────────
const changeRoleSchema = Joi.object({
  role: Joi.string()
    .valid(...ADMIN_ASSIGNABLE_ROLES)
    .required(),
});

module.exports = {
  loginSchema,
  registerSchema,
  createINSSchema,
  updateScenarioSchema,
  updateDataSchema,
  saveSetSchema,
  createDCDCSchema,
  createCableHarnessSchema,
  createIMUSchema,
  updateProfileSchema,
  changePasswordSchema,
  changeRoleSchema,
};
