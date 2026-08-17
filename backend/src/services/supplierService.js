const repository = require("../repositories/supplierRepository");
const { nextStatus } = require("../domain/supplierStateMachine");
const { assertNotSelfApproval, assertRejectionReasonProvided, normalizeVatId } = require("../domain/supplierRules");
const { AppError } = require("../errors/AppError");

/**
 * Format a Mongoose document (or lean object) for API response.
 * Converts _id → id and removes __v.
 */
function format(doc) {
  if (!doc) return null;
  const obj = { ...doc };
  obj.id = obj._id.toString();
  delete obj._id;
  delete obj.__v;
  return obj;
}

/**
 * List all suppliers.
 */
async function listSuppliers() {
  const docs = await repository.findAll();
  return docs.map(format);
}

/**
 * Get a single supplier by id.
 */
async function getSupplier(id) {
  const doc = await repository.findById(id);
  if (!doc) throw new AppError("SUPPLIER_NOT_FOUND", 404, `Supplier with id '${id}' not found.`);
  return format(doc);
}

/**
 * Create a new supplier in DRAFT status.
 */
async function createSupplier(payload, actingUser) {
  const normalizedVat = normalizeVatId(payload.vatId);
  const existing = await repository.findByVatId(normalizedVat);
  if (existing) {
    throw new AppError("VAT_ID_ALREADY_EXISTS", 409, "A supplier with this VAT ID already exists.");
  }

  const doc = await repository.create({
    companyName:  payload.companyName.trim(),
    vatId:        normalizedVat,
    country:      payload.country.trim(),
    contactEmail: payload.contactEmail.trim().toLowerCase(),
    status:       "DRAFT",
    createdBy:    actingUser.id,
  });
  return format(doc);
}

/**
 * Transition a supplier through the state machine.
 * action: 'submit' | 'approve' | 'reject'
 * extra: { reason } (required for reject)
 */
async function transitionSupplier(id, action, actingUser, extra = {}) {
  const supplier = await repository.findById(id);
  if (!supplier) throw new AppError("SUPPLIER_NOT_FOUND", 404, `Supplier with id '${id}' not found.`);

  // Order matters: status transition check first, then four-eyes, then reason
  const newStatus = nextStatus(supplier.status, action); // throws INVALID_STATUS_TRANSITION

  if (action === "approve" || action === "reject") {
    assertNotSelfApproval(supplier, actingUser.id);
  }
  if (action === "reject") {
    assertRejectionReasonProvided(extra.reason);
  }

  const patch = { status: newStatus, updatedAt: new Date() };
  if (action === "approve") {
    patch.approvedBy = actingUser.id;
  }
  if (action === "reject") {
    patch.rejectedBy = actingUser.id;
    patch.rejectionReason = extra.reason.trim();
  }

  const updated = await repository.updateById(id, patch);
  return format(updated);
}

module.exports = { listSuppliers, getSupplier, createSupplier, transitionSupplier };
