const { AppError } = require("../errors/AppError");

/**
 * Throws SELF_APPROVAL_NOT_ALLOWED if the acting user is the supplier creator.
 */
function assertNotSelfApproval(supplier, actingUserId) {
  if (supplier.createdBy === actingUserId) {
    throw new AppError(
      "SELF_APPROVAL_NOT_ALLOWED",
      403,
      "The creator of a supplier cannot approve their own supplier."
    );
  }
}

/**
 * Throws REJECTION_REASON_REQUIRED if reason is empty, whitespace-only, or missing.
 */
function assertRejectionReasonProvided(reason) {
  if (!reason || !reason.trim()) {
    throw new AppError(
      "REJECTION_REASON_REQUIRED",
      400,
      "A rejection reason is required."
    );
  }
}

/**
 * Single source of truth for VAT ID normalization: trim + uppercase.
 */
function normalizeVatId(vatId) {
  return vatId.trim().toUpperCase();
}

module.exports = { assertNotSelfApproval, assertRejectionReasonProvided, normalizeVatId };
