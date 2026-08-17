const { Supplier } = require("../models/Supplier");

/**
 * Fetch all suppliers, newest first.
 */
async function findAll() {
  return Supplier.find().sort({ createdAt: -1 }).lean();
}

/**
 * Fetch a single supplier by Mongo _id. Returns null if not found.
 */
async function findById(id) {
  return Supplier.findById(id).lean();
}

/**
 * Fetch supplier by normalized VAT ID. Returns null if not found.
 */
async function findByVatId(vatId) {
  return Supplier.findOne({ vatId }).lean();
}

/**
 * Create and persist a new supplier.
 */
async function create(data) {
  const doc = new Supplier(data);
  const saved = await doc.save();
  return saved.toObject();
}

/**
 * Apply a partial update (patch) to a supplier by id. Returns the updated document.
 */
async function updateById(id, patch) {
  return Supplier.findByIdAndUpdate(id, patch, { new: true, runValidators: true }).lean();
}

module.exports = { findAll, findById, findByVatId, create, updateById };
