/**
 * Scenario verification — uses mongodb-memory-server (no live MongoDB required).
 * Runs all 8 spec scenarios via supertest.
 * Usage: node scripts/verify-scenarios-mem.js
 */

"use strict";

async function main() {
  const { MongoMemoryServer } = require("mongodb-memory-server");
  const mongoose = require("mongoose");
  const supertest = require("supertest");
  const { app } = require("../src/app");

  console.log("\n=== Supplier Management — Scenario Verification (in-memory DB) ===\n");

  const mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });

  const req = supertest(app);
  let passed = 0;
  let failed = 0;

  function check(label, condition, detail) {
    if (condition) {
      console.log(`  ✅ ${label}: PASS — ${detail}`);
      passed++;
    } else {
      console.log(`  ❌ ${label}: FAIL — ${detail}`);
      failed++;
    }
  }

  // --- Scenario 1: Successfully create a supplier ---
  console.log("Scenario 1: Create supplier");
  const s1 = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "Scenario Co", vatId: "SC001TEST", country: "Germany", contactEmail: "scenario@test.de" });
  check("S1", s1.status === 201 && s1.body.status === "DRAFT" && s1.body.createdBy === "user-anna",
    `status=${s1.body.status}, createdBy=${s1.body.createdBy}, id=${s1.body.id}`);
  const supplierId = s1.body.id;

  // --- Scenario 2: Prevent duplicate VAT ---
  console.log("\nScenario 2: Prevent duplicate VAT ID");
  const s2 = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "Another Co", vatId: "SC001TEST", country: "France", contactEmail: "another@test.fr" });
  check("S2-exact", s2.status === 409 && s2.body.code === "VAT_ID_ALREADY_EXISTS",
    `Exact duplicate blocked: HTTP ${s2.status} ${s2.body.code}`);

  const s2b = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "Case Co", vatId: "sc001test", country: "Spain", contactEmail: "case@test.es" });
  check("S2-lowercase", s2b.status === 409 && s2b.body.code === "VAT_ID_ALREADY_EXISTS",
    `Lowercase variant blocked: HTTP ${s2b.status} ${s2b.body.code}`);

  const s2c = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "Space Co", vatId: "  SC001TEST  ", country: "Italy", contactEmail: "sp@test.it" });
  check("S2-whitespace", s2c.status === 409 && s2c.body.code === "VAT_ID_ALREADY_EXISTS",
    `Whitespace variant blocked: HTTP ${s2c.status} ${s2c.body.code}`);

  // --- Scenario 3: Submit for approval ---
  console.log("\nScenario 3: Submit for approval");
  const s3 = await req.post(`/api/suppliers/${supplierId}/submit`)
    .set("X-User-Id", "user-anna");
  check("S3", s3.status === 200 && s3.body.status === "PENDING_APPROVAL",
    `status=${s3.body.status}`);

  // --- Scenario 4: Approve through second user ---
  console.log("\nScenario 4: Approve by different user (Max)");
  const s4create = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "Approve Co", vatId: "AP001TEST", country: "Germany", contactEmail: "approve@test.de" });
  const approveSupplierId = s4create.body.id;
  await req.post(`/api/suppliers/${approveSupplierId}/submit`).set("X-User-Id", "user-anna");
  const s4 = await req.post(`/api/suppliers/${approveSupplierId}/approve`)
    .set("X-User-Id", "user-max");
  check("S4", s4.status === 200 && s4.body.status === "APPROVED" && s4.body.approvedBy === "user-max",
    `status=${s4.body.status}, approvedBy=${s4.body.approvedBy}`);

  // --- Scenario 5: Prevent self-approval (backend enforced — no frontend) ---
  console.log("\nScenario 5: Self-approval blocked (backend only — no frontend)");
  const s5 = await req.post(`/api/suppliers/${supplierId}/approve`)
    .set("X-User-Id", "user-anna"); // Anna tries to approve her own
  check("S5", s5.status === 403 && s5.body.code === "SELF_APPROVAL_NOT_ALLOWED",
    `HTTP ${s5.status} ${s5.body.code}`);

  // Also verify self-reject is blocked
  const s5r = await req.post(`/api/suppliers/${supplierId}/reject`)
    .set("X-User-Id", "user-anna")
    .send({ reason: "Self reject attempt" });
  check("S5-reject", s5r.status === 403 && s5r.body.code === "SELF_APPROVAL_NOT_ALLOWED",
    `Self-reject also blocked: HTTP ${s5r.status} ${s5r.body.code}`);

  // --- Scenario 6: Reject without reason is blocked ---
  console.log("\nScenario 6: Reject without reason blocked");
  const s6empty = await req.post(`/api/suppliers/${supplierId}/reject`)
    .set("X-User-Id", "user-max")
    .send({ reason: "" });
  check("S6-empty", s6empty.status === 400,
    `Empty reason blocked: HTTP ${s6empty.status} ${s6empty.body.code}`);

  const s6ws = await req.post(`/api/suppliers/${supplierId}/reject`)
    .set("X-User-Id", "user-max")
    .send({ reason: "   " });
  check("S6-whitespace", s6ws.status === 400,
    `Whitespace reason blocked: HTTP ${s6ws.status} ${s6ws.body.code}`);

  const s6missing = await req.post(`/api/suppliers/${supplierId}/reject`)
    .set("X-User-Id", "user-max")
    .send({});
  check("S6-missing", s6missing.status === 400,
    `Missing reason blocked: HTTP ${s6missing.status} ${s6missing.body.code}`);

  // --- Scenario 7: Prevent invalid status transitions ---
  console.log("\nScenario 7: Invalid status transitions blocked");
  // APPROVED → approve again
  const s7a = await req.post(`/api/suppliers/${approveSupplierId}/approve`)
    .set("X-User-Id", "user-max");
  check("S7-approved-approve-again", s7a.status === 409 && s7a.body.code === "INVALID_STATUS_TRANSITION",
    `APPROVED→approve: HTTP ${s7a.status} ${s7a.body.code}`);

  // PENDING_APPROVAL → submit again
  const s7b = await req.post(`/api/suppliers/${supplierId}/submit`)
    .set("X-User-Id", "user-anna");
  check("S7-pending-submit-again", s7b.status === 409 && s7b.body.code === "INVALID_STATUS_TRANSITION",
    `PENDING→submit: HTTP ${s7b.status} ${s7b.body.code}`);

  // DRAFT → approve (skipping submit)
  const s7draftCreate = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "Draft Co", vatId: "DR001TEST", country: "Germany", contactEmail: "draft@test.de" });
  const s7c = await req.post(`/api/suppliers/${s7draftCreate.body.id}/approve`)
    .set("X-User-Id", "user-max");
  check("S7-draft-approve", s7c.status === 409 && s7c.body.code === "INVALID_STATUS_TRANSITION",
    `DRAFT→approve skipping submit: HTTP ${s7c.status} ${s7c.body.code}`);

  // --- Scenario 8: Handle API errors — structured error responses ---
  console.log("\nScenario 8: Structured error responses for frontend");
  // Missing auth
  const s8auth = await req.post("/api/suppliers")
    .send({ companyName: "X", vatId: "X999NEW", country: "X", contactEmail: "x@x.com" });
  check("S8-missing-auth", s8auth.status === 401 && s8auth.body.code === "UNKNOWN_USER",
    `Missing X-User-Id: HTTP ${s8auth.status} ${s8auth.body.code}`);

  // Validation error
  const s8val = await req.post("/api/suppliers")
    .set("X-User-Id", "user-anna")
    .send({ companyName: "", vatId: "NEWVAL001", country: "Germany", contactEmail: "v@v.com" });
  check("S8-validation", s8val.status === 400 && s8val.body.code === "VALIDATION_ERROR",
    `Validation error: HTTP ${s8val.status} ${s8val.body.code}`);

  // Not found
  const s8nf = await req.get("/api/suppliers/000000000000000000000000");
  check("S8-not-found", s8nf.status === 404 && s8nf.body.code === "SUPPLIER_NOT_FOUND",
    `Not found: HTTP ${s8nf.status} ${s8nf.body.code}`);

  // Invalid ObjectId (CastError → 404)
  const s8cast = await req.get("/api/suppliers/not-a-valid-id");
  check("S8-invalid-id", s8cast.status === 404 && s8cast.body.code === "SUPPLIER_NOT_FOUND",
    `Invalid ObjectId: HTTP ${s8cast.status} ${s8cast.body.code}`);

  // --- Full reject happy path ---
  console.log("\nBonus: Full reject happy-path");
  const sReject = await req.post(`/api/suppliers/${supplierId}/reject`)
    .set("X-User-Id", "user-max")
    .send({ reason: "The VAT information could not be verified." });
  check("REJECT-happy-path", sReject.status === 200 && sReject.body.status === "REJECTED"
    && sReject.body.rejectedBy === "user-max"
    && sReject.body.rejectionReason === "The VAT information could not be verified.",
    `status=${sReject.body.status}, by=${sReject.body.rejectedBy}`);

  // GET /api/users
  console.log("\nBonus: GET /api/users");
  const users = await req.get("/api/users");
  check("GET-users", users.status === 200 && Array.isArray(users.body) && users.body.length === 2,
    `Returned ${users.body.length} users: ${users.body.map(u => u.name).join(", ")}`);

  // GET /health
  const health = await req.get("/health");
  check("GET-health", health.status === 200 && health.body.status === "ok",
    `Health: ${JSON.stringify(health.body)}`);

  // Summary
  console.log(`\n=== Summary: ${passed} passed, ${failed} failed ===\n`);

  await mongoose.disconnect();
  await mongoServer.stop();

  if (failed > 0) process.exit(1);
}

main().catch((err) => { console.error("Fatal:", err); process.exit(1); });
