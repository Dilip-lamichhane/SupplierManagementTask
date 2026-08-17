/**
 * Scenario verification script — runs all 8 spec scenarios against a live backend.
 * Run: node scripts/verify-scenarios.js
 * Requires backend running on http://localhost:3001
 */

const http = require("http");

const BASE = "http://localhost:3001";

function req(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const bodyStr = body ? JSON.stringify(body) : null;
    const options = {
      method,
      hostname: "localhost",
      port: 3001,
      path,
      headers: {
        "Content-Type": "application/json",
        ...(bodyStr ? { "Content-Length": Buffer.byteLength(bodyStr) } : {}),
        ...headers,
      },
    };
    const clientReq = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    clientReq.on("error", reject);
    if (bodyStr) clientReq.write(bodyStr);
    clientReq.end();
  });
}

function pass(scenario, detail) {
  console.log(`✅ Scenario ${scenario}: PASS — ${detail}`);
}
function fail(scenario, detail) {
  console.log(`❌ Scenario ${scenario}: FAIL — ${detail}`);
  process.exitCode = 1;
}
function check(scenario, condition, detail) {
  condition ? pass(scenario, detail) : fail(scenario, detail);
}

async function run() {
  console.log("\n=== Supplier Management — Scenario Verification ===\n");

  // Check backend is up
  try {
    const health = await req("GET", "/health");
    if (health.status !== 200) throw new Error("Health check failed");
    console.log("Backend is running ✓\n");
  } catch {
    console.error("❌ Backend not running on http://localhost:3001 — start with: cd backend && npm run dev");
    process.exit(1);
  }

  // --- Scenario 1: Successfully create a supplier ---
  const s1 = await req("POST", "/api/suppliers",
    { companyName: "Scenario Co", vatId: "SC001TEST", country: "Germany", contactEmail: "scenario@test.de" },
    { "X-User-Id": "user-anna" }
  );
  check(1, s1.status === 201 && s1.body.status === "DRAFT" && s1.body.createdBy === "user-anna",
    `Created supplier id=${s1.body.id}, status=${s1.body.status}`);
  const supplierId = s1.body.id;

  // --- Scenario 2: Prevent duplicate VAT ---
  const s2 = await req("POST", "/api/suppliers",
    { companyName: "Another Co", vatId: "SC001TEST", country: "France", contactEmail: "another@test.fr" },
    { "X-User-Id": "user-anna" }
  );
  check(2, s2.status === 409 && s2.body.code === "VAT_ID_ALREADY_EXISTS",
    `Duplicate VAT blocked: ${s2.body.code}`);

  // Scenario 2b: lowercase variant also blocked
  const s2b = await req("POST", "/api/suppliers",
    { companyName: "Case Co", vatId: "sc001test", country: "Spain", contactEmail: "case@test.es" },
    { "X-User-Id": "user-anna" }
  );
  check("2b", s2b.status === 409 && s2b.body.code === "VAT_ID_ALREADY_EXISTS",
    `Lowercase VAT duplicate blocked: ${s2b.body.code}`);

  // --- Scenario 3: Submit for approval ---
  const s3 = await req("POST", `/api/suppliers/${supplierId}/submit`, null,
    { "X-User-Id": "user-anna" }
  );
  check(3, s3.status === 200 && s3.body.status === "PENDING_APPROVAL",
    `Submitted → status=${s3.body.status}`);

  // --- Scenario 4: Approve through second user (Max) ---
  // First create a fresh supplier for clean approval flow
  const s4create = await req("POST", "/api/suppliers",
    { companyName: "Approve Co", vatId: "AP001TEST", country: "Germany", contactEmail: "approve@test.de" },
    { "X-User-Id": "user-anna" }
  );
  const approveSupplierId = s4create.body.id;
  await req("POST", `/api/suppliers/${approveSupplierId}/submit`, null, { "X-User-Id": "user-anna" });
  const s4 = await req("POST", `/api/suppliers/${approveSupplierId}/approve`, null,
    { "X-User-Id": "user-max" }
  );
  check(4, s4.status === 200 && s4.body.status === "APPROVED" && s4.body.approvedBy === "user-max",
    `Approved by Max → status=${s4.body.status}, approvedBy=${s4.body.approvedBy}`);

  // --- Scenario 5: Prevent self-approval (backend enforced) ---
  // Use the original supplierId which is PENDING_APPROVAL
  const s5 = await req("POST", `/api/suppliers/${supplierId}/approve`, null,
    { "X-User-Id": "user-anna" } // Anna tries to approve her own
  );
  check(5, s5.status === 403 && s5.body.code === "SELF_APPROVAL_NOT_ALLOWED",
    `Self-approval blocked: ${s5.body.code}`);

  // --- Scenario 6: Reject without reason is blocked ---
  const s6empty = await req("POST", `/api/suppliers/${supplierId}/reject`,
    { reason: "" },
    { "X-User-Id": "user-max" }
  );
  check("6a", s6empty.status === 400 && s6empty.body.code === "VALIDATION_ERROR",
    `Empty reason blocked: ${s6empty.body.code}`);

  const s6ws = await req("POST", `/api/suppliers/${supplierId}/reject`,
    { reason: "   " },
    { "X-User-Id": "user-max" }
  );
  check("6b", s6ws.status === 400 && s6ws.body.code === "VALIDATION_ERROR",
    `Whitespace-only reason blocked: ${s6ws.body.code}`);

  // --- Scenario 7: Prevent invalid status transitions ---
  // Try to approve an already-APPROVED supplier
  const s7 = await req("POST", `/api/suppliers/${approveSupplierId}/approve`, null,
    { "X-User-Id": "user-max" }
  );
  check(7, s7.status === 409 && s7.body.code === "INVALID_STATUS_TRANSITION",
    `Terminal state transition blocked: ${s7.body.code}`);

  // Try to submit a PENDING_APPROVAL supplier
  const s7b = await req("POST", `/api/suppliers/${supplierId}/submit`, null,
    { "X-User-Id": "user-anna" }
  );
  check("7b", s7b.status === 409 && s7b.body.code === "INVALID_STATUS_TRANSITION",
    `PENDING→submit blocked: ${s7b.body.code}`);

  // --- Scenario 8: Handle frontend API errors (backend returns structured errors) ---
  // Missing X-User-Id → 401
  const s8auth = await req("POST", "/api/suppliers",
    { companyName: "X", vatId: "X999", country: "X", contactEmail: "x@x.com" }
  );
  check("8a", s8auth.status === 401 && s8auth.body.code === "UNKNOWN_USER",
    `Missing auth header: ${s8auth.body.code}`);

  // Missing required field → 400 VALIDATION_ERROR
  const s8val = await req("POST", "/api/suppliers",
    { companyName: "", vatId: "NEWVAT001", country: "Germany", contactEmail: "v@v.com" },
    { "X-User-Id": "user-anna" }
  );
  check("8b", s8val.status === 400 && s8val.body.code === "VALIDATION_ERROR",
    `Validation error: ${s8val.body.code}`);

  // 404 on unknown id
  const s8notfound = await req("GET", "/api/suppliers/000000000000000000000000");
  check("8c", s8notfound.status === 404 && s8notfound.body.code === "SUPPLIER_NOT_FOUND",
    `Not found: ${s8notfound.body.code}`);

  // --- Reject with valid reason (full reject happy path) ---
  const sReject = await req("POST", `/api/suppliers/${supplierId}/reject`,
    { reason: "The VAT information could not be verified." },
    { "X-User-Id": "user-max" }
  );
  check("reject-happy-path", sReject.status === 200 && sReject.body.status === "REJECTED"
    && sReject.body.rejectedBy === "user-max"
    && sReject.body.rejectionReason === "The VAT information could not be verified.",
    `Rejected → status=${sReject.body.status}, by=${sReject.body.rejectedBy}`);

  // GET /api/users
  const users = await req("GET", "/api/users");
  check("users-endpoint", users.status === 200 && Array.isArray(users.body) && users.body.length === 2,
    `GET /api/users returned ${users.body.length} users`);

  console.log("\n=== Verification Complete ===\n");
}

run().catch((err) => { console.error("Fatal:", err); process.exit(1); });
