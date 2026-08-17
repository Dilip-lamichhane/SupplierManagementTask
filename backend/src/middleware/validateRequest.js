const { AppError } = require("../errors/AppError");

/**
 * Returns an Express middleware that validates req.body against the given Joi schema.
 */
function validateRequest(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const message = error.details.map((d) => d.message).join("; ");
      return next(new AppError("VALIDATION_ERROR", 400, message));
    }
    req.body = value;
    next();
  };
}

module.exports = { validateRequest };
