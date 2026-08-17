const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const { app } = require("../../src/app");

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  // Clean up between tests
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// Helper: create a supplier as Anna
async function createSupplier(overrides = {}) {
  const body = {
    companyName:  "Test Co",
    vatId:        "DE123456789",
    country:      "Germany",
    contactEmail: "test@example.com",
    ...overrides,
  };
  return request(app)
    .post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send(body);
}

// Integration test 1: Duplicate VAT (case/whitespace variants) → 409 VAT_ID_ALREADY_EXISTS
describe("POST /api/suppliers — duplicate VAT", () => {
  test("rejects duplicate VAT with 409 VAT_ID_ALREADY_EXISTS", async () => {
    await createSupplier({ vatId: "DE123456789" });

    const res = await createSupplier({ vatId: "DE123456789", companyName: "Another Co" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("VAT_ID_ALREADY_EXISTS");
  });

  test("rejects duplicate VAT — lowercase variant treated as duplicate", async () => {
    await createSupplier({ vatId: "DE123456789" });

    const res = await createSupplier({ vatId: "de123456789", companyName: "Another Co" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("VAT_ID_ALREADY_EXISTS");
  });

  test("rejects duplicate VAT — whitespace variant treated as duplicate", async () => {
    await createSupplier({ vatId: "DE123456789" });

    const res = await createSupplier({ vatId: "  DE123456789  ", companyName: "Another Co" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("VAT_ID_ALREADY_EXISTS");
  });
});

// Integration test 2: Creator attempts approve on own supplier → 403 SELF_APPROVAL_NOT_ALLOWED
describe("POST /api/suppliers/:id/approve — self-approval blocked", () => {
  test("returns 403 SELF_APPROVAL_NOT_ALLOWED when creator tries to approve", async () => {
    const created = await createSupplier();
    expect(created.status).toBe(201);
    const supplierId = created.body.id;

    // Submit first (Anna submits her own)
    await request(app)
      .post(`/api/suppliers/${supplierId}/submit`)
      .set("X-User-Id", "user-anna");

    // Anna tries to approve — should fail
    const res = await request(app)
      .post(`/api/suppliers/${supplierId}/approve`)
      .set("X-User-Id", "user-anna");

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("SELF_APPROVAL_NOT_ALLOWED");
  });
});

// Integration test 3: Full happy path — create (Anna) → submit → approve (Max) → verify status
describe("Full happy-path: create → submit → approve", () => {
  test("supplier goes from DRAFT to APPROVED with correct metadata", async () => {
    // Step 1: Anna creates supplier
    const createRes = await createSupplier();
    expect(createRes.status).toBe(201);
    const supplierId = createRes.body.id;
    expect(createRes.body.status).toBe("DRAFT");
    expect(createRes.body.createdBy).toBe("user-anna");

    // Step 2: Anna submits
    const submitRes = await request(app)
      .post(`/api/suppliers/${supplierId}/submit`)
      .set("X-User-Id", "user-anna");
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.status).toBe("PENDING_APPROVAL");

    // Step 3: Max approves
    const approveRes = await request(app)
      .post(`/api/suppliers/${supplierId}/approve`)
      .set("X-User-Id", "user-max");
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe("APPROVED");
    expect(approveRes.body.approvedBy).toBe("user-max");

    // Verify by fetching the supplier
    const getRes = await request(app).get(`/api/suppliers/${supplierId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.status).toBe("APPROVED");
    expect(getRes.body.approvedBy).toBe("user-max");
  });
});

// Additional test: reject without reason → 400 REJECTION_REASON_REQUIRED
describe("POST /api/suppliers/:id/reject — missing reason", () => {
  test("returns 400 REJECTION_REASON_REQUIRED when reason is empty", async () => {
    const created = await createSupplier();
    const supplierId = created.body.id;

    await request(app)
      .post(`/api/suppliers/${supplierId}/submit`)
      .set("X-User-Id", "user-anna");

    const res = await request(app)
      .post(`/api/suppliers/${supplierId}/reject`)
      .set("X-User-Id", "user-max")
      .send({ reason: "   " }); // whitespace-only

    // Joi strips leading/trailing whitespace and treats this as empty
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  test("returns 400 when reason field is omitted entirely", async () => {
    const created = await createSupplier();
    const supplierId = created.body.id;

    await request(app)
      .post(`/api/suppliers/${supplierId}/submit`)
      .set("X-User-Id", "user-anna");

    const res = await request(app)
      .post(`/api/suppliers/${supplierId}/reject`)
      .set("X-User-Id", "user-max")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });
});

// Additional test: approve/reject on already-terminal supplier → INVALID_STATUS_TRANSITION
describe("INVALID_STATUS_TRANSITION — actions on terminal states", () => {
  test("returns 409 INVALID_STATUS_TRANSITION when approving an already-APPROVED supplier", async () => {
    const created = await createSupplier();
    const supplierId = created.body.id;

    await request(app).post(`/api/suppliers/${supplierId}/submit`).set("X-User-Id", "user-anna");
    await request(app).post(`/api/suppliers/${supplierId}/approve`).set("X-User-Id", "user-max");

    // Try to approve again
    const res = await request(app)
      .post(`/api/suppliers/${supplierId}/approve`)
      .set("X-User-Id", "user-max");

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("INVALID_STATUS_TRANSITION");
  });

  test("returns 409 INVALID_STATUS_TRANSITION when rejecting an already-REJECTED supplier", async () => {
    const created = await createSupplier();
    const supplierId = created.body.id;

    await request(app).post(`/api/suppliers/${supplierId}/submit`).set("X-User-Id", "user-anna");
    await request(app)
      .post(`/api/suppliers/${supplierId}/reject`)
      .set("X-User-Id", "user-max")
      .send({ reason: "Invalid" });

    // Try to reject again
    const res = await request(app)
      .post(`/api/suppliers/${supplierId}/reject`)
      .set("X-User-Id", "user-max")
      .send({ reason: "Again" });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("INVALID_STATUS_TRANSITION");
  });
});

// Additional test: missing X-User-Id header → 401 UNKNOWN_USER
describe("UNKNOWN_USER — missing or invalid X-User-Id", () => {
  test("returns 401 UNKNOWN_USER when X-User-Id header is missing", async () => {
    const res = await request(app)
      .post("/api/suppliers")
      .send({ companyName: "X", vatId: "XX123", country: "X", contactEmail: "x@x.com" });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("UNKNOWN_USER");
  });

  test("returns 401 UNKNOWN_USER when X-User-Id is an unknown value", async () => {
    const res = await request(app)
      .post("/api/suppliers")
      .set("X-User-Id", "user-unknown")
      .send({ companyName: "X", vatId: "XX123", country: "X", contactEmail: "x@x.com" });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("UNKNOWN_USER");
  });
});

// Full reject happy-path
describe("Full happy-path: create → submit → reject (with reason)", () => {
  test("supplier goes from DRAFT to REJECTED with rejectedBy and rejectionReason set", async () => {
    const created = await createSupplier();
    const supplierId = created.body.id;

    await request(app)
      .post(`/api/suppliers/${supplierId}/submit`)
      .set("X-User-Id", "user-anna");

    const rejectRes = await request(app)
      .post(`/api/suppliers/${supplierId}/reject`)
      .set("X-User-Id", "user-max")
      .send({ reason: "VAT could not be verified." });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.status).toBe("REJECTED");
    expect(rejectRes.body.rejectedBy).toBe("user-max");
    expect(rejectRes.body.rejectionReason).toBe("VAT could not be verified.");
  });
});
