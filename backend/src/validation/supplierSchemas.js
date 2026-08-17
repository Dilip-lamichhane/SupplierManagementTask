const Joi = require("joi");

const createSupplierSchema = Joi.object({
  companyName:  Joi.string().trim().min(1).required().messages({
    "string.empty": "companyName is required",
    "any.required": "companyName is required",
  }),
  vatId: Joi.string().trim().min(1).required().messages({
    "string.empty": "vatId is required",
    "any.required": "vatId is required",
  }),
  country: Joi.string().trim().min(1).required().messages({
    "string.empty": "country is required",
    "any.required": "country is required",
  }),
  contactEmail: Joi.string().trim().email({ tlds: { allow: false } }).required().messages({
    "string.email": "contactEmail must be a valid email address",
    "string.empty": "contactEmail is required",
    "any.required": "contactEmail is required",
  }),
});

const rejectSupplierSchema = Joi.object({
  reason: Joi.string().trim().min(1).required().messages({
    "string.empty": "reason is required",
    "any.required": "reason is required",
  }),
});

module.exports = { createSupplierSchema, rejectSupplierSchema };
