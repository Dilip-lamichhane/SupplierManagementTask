const { AppError } = require("../errors/AppError");

const TRANSITIONS = {
  DRAFT:            { submit: "PENDING_APPROVAL" },
  PENDING_APPROVAL: { approve: "APPROVED", reject: "REJECTED" },
  APPROVED:         {},
  REJECTED:         {},
};

/**
 * Returns the next status for a given current status + action.
 * Throws INVALID_STATUS_TRANSITION if the transition is not allowed.
 */
function nextStatus(currentStatus, action) {
  const next = TRANSITIONS[currentStatus]?.[action];
  if (!next) {
    throw new AppError(
      "INVALID_STATUS_TRANSITION",
      409,
      `Cannot perform '${action}' on a supplier in status '${currentStatus}'.`
    );
  }
  return next;
}

module.exports = { nextStatus, TRANSITIONS };
