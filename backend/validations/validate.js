// ============================================================
// validations/validate.js — VALIDATION MIDDLEWARE FACTORY
// Returns an Express middleware that validates req.body against
// a Joi schema. On failure → 422 with descriptive message.
// Usage: router.post("/login", validate(schemas.loginSchema), controller)
// ============================================================

/**
 * @param {import("joi").Schema} schema - Joi schema to validate against
 * @param {"body"|"query"|"params"} [source="body"] - which part of req to validate
 */
const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false, // return all errors, not just the first
      stripUnknown: true, // remove unknown keys for safety
      allowUnknown: false,
    });

    if (error) {
      const messages = error.details.map((d) => d.message).join("; ");
      return res.status(422).json({
        success: false,
        message: `Validation error: ${messages}`,
      });
    }

    // Replace req[source] with the sanitized/coerced value
    req[source] = value;
    next();
  };

module.exports = validate;
