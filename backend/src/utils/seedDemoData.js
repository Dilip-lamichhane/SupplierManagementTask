require("dotenv").config();

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const { Supplier } = require("../models/Supplier");

const DEMO_SUPPLIERS = [
  {
    companyName:  "Alpha AG",
    vatId:        "DE987654321",
    country:      "Germany",
    contactEmail: "contact@alpha.example",
    status:       "APPROVED",
    createdBy:    "user-anna",
    approvedBy:   "user-max",
    rejectedBy:   null,
    rejectionReason: null,
  },
  {
    companyName:  "Beta Ltd",
    vatId:        "GB123456789",
    country:      "United Kingdom",
    contactEmail: "info@beta.example",
    status:       "PENDING_APPROVAL",
    createdBy:    "user-anna",
    approvedBy:   null,
    rejectedBy:   null,
    rejectionReason: null,
  },
  {
    companyName:  "Gamma SA",
    vatId:        "FR112233445",
    country:      "France",
    contactEmail: "hello@gamma.example",
    status:       "REJECTED",
    createdBy:    "user-anna",
    approvedBy:   null,
    rejectedBy:   "user-max",
    rejectionReason: "The provided VAT information could not be verified.",
  },
  {
    companyName:  "Delta Inc",
    vatId:        "US998877665",
    country:      "United States",
    contactEmail: "admin@delta.example",
    status:       "DRAFT",
    createdBy:    "user-anna",
    approvedBy:   null,
    rejectedBy:   null,
    rejectionReason: null,
  },
];

async function seed() {
  try {
    await connectDB();
    const count = await Supplier.countDocuments();
    if (count > 0) {
      console.log(`Database already has ${count} suppliers. Skipping seed.`);
      await mongoose.disconnect();
      return;
    }
    await Supplier.insertMany(DEMO_SUPPLIERS);
    console.log(`Seeded ${DEMO_SUPPLIERS.length} demo suppliers.`);
    await mongoose.disconnect();
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
}

seed();
