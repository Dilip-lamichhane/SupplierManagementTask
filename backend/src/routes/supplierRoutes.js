const express = require("express");
const router = express.Router();

const controller = require("../controllers/supplierController");
const { currentUser } = require("../middleware/currentUser");
const { validateRequest } = require("../middleware/validateRequest");
const { createSupplierSchema, rejectSupplierSchema } = require("../validation/supplierSchemas");

// Users route
router.get("/users", controller.listUsers);

// Supplier routes
router.get("/suppliers",           controller.listSuppliers);
router.get("/suppliers/:id",       controller.getSupplier);
router.post("/suppliers",          currentUser, validateRequest(createSupplierSchema), controller.createSupplier);
router.post("/suppliers/:id/submit",  currentUser, controller.submitSupplier);
router.post("/suppliers/:id/approve", currentUser, controller.approveSupplier);
router.post("/suppliers/:id/reject",  currentUser, validateRequest(rejectSupplierSchema), controller.rejectSupplier);

module.exports = router;
