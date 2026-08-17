const { AppError } = require("../errors/AppError");

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error("[ErrorHandler]", err.stack || err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ code: err.code, message: err.message });
  }

  // Mongoose CastError — invalid ObjectId in :id param → treat as not found
  if (err.name === "CastError" && err.kind === "ObjectId") {
    return res.status(404).json({ code: "SUPPLIER_NOT_FOUND", message: "Supplier not found." });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    return res.status(409).json({ code: "VAT_ID_ALREADY_EXISTS", message: "A supplier with this VAT ID already exists." });
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({ code: "VALIDATION_ERROR", message: err.message });
  }

  return res.status(500).json({ code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred." });
}

module.exports = { errorHandler };
