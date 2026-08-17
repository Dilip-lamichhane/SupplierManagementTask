const supplierService = require("../services/supplierService");
const { USERS } = require("../utils/seedUsers");

// GET /api/suppliers
async function listSuppliers(req, res, next) {
  try {
    const suppliers = await supplierService.listSuppliers();
    res.json(suppliers);
  } catch (err) {
    next(err);
  }
}

// GET /api/suppliers/:id
async function getSupplier(req, res, next) {
  try {
    const supplier = await supplierService.getSupplier(req.params.id);
    res.json(supplier);
  } catch (err) {
    next(err);
  }
}

// POST /api/suppliers
async function createSupplier(req, res, next) {
  try {
    const supplier = await supplierService.createSupplier(req.body, req.user);
    res.status(201).json(supplier);
  } catch (err) {
    next(err);
  }
}

// POST /api/suppliers/:id/submit
async function submitSupplier(req, res, next) {
  try {
    const supplier = await supplierService.transitionSupplier(req.params.id, "submit", req.user);
    res.json(supplier);
  } catch (err) {
    next(err);
  }
}

// POST /api/suppliers/:id/approve
async function approveSupplier(req, res, next) {
  try {
    const supplier = await supplierService.transitionSupplier(req.params.id, "approve", req.user);
    res.json(supplier);
  } catch (err) {
    next(err);
  }
}

// POST /api/suppliers/:id/reject
async function rejectSupplier(req, res, next) {
  try {
    const supplier = await supplierService.transitionSupplier(
      req.params.id,
      "reject",
      req.user,
      { reason: req.body.reason }
    );
    res.json(supplier);
  } catch (err) {
    next(err);
  }
}

// GET /api/users
function listUsers(req, res) {
  res.json(USERS);
}

module.exports = { listSuppliers, getSupplier, createSupplier, submitSupplier, approveSupplier, rejectSupplier, listUsers };
