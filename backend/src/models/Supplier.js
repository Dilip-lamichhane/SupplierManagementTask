const mongoose = require("mongoose");
const { Schema } = mongoose;

const SupplierStatus = Object.freeze({
  DRAFT: "DRAFT",
  PENDING_APPROVAL: "PENDING_APPROVAL",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
});

const supplierSchema = new Schema(
  {
    companyName:     { type: String, required: true, trim: true },
    vatId:           { type: String, required: true, trim: true, uppercase: true },
    country:         { type: String, required: true, trim: true },
    contactEmail:    { type: String, required: true, trim: true, lowercase: true },
    status:          { type: String, enum: Object.values(SupplierStatus), default: SupplierStatus.DRAFT },
    createdBy:       { type: String, required: true },
    createdAt:       { type: Date, default: Date.now },
    approvedBy:      { type: String, default: null },
    rejectedBy:      { type: String, default: null },
    rejectionReason: { type: String, default: null },
    updatedAt:       { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// Uniqueness on normalized VAT ID — case-insensitive, trimmed via pre-save hook + index
supplierSchema.index({ vatId: 1 }, { unique: true });

const Supplier = mongoose.model("Supplier", supplierSchema);

module.exports = { Supplier, SupplierStatus };
