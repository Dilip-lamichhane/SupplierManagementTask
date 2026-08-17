# TEST EVIDENCE — Supplier Management System

**Date:** 2025-01-30  
**Database:** MongoDB Atlas (`cluster0.rniikyg.mongodb.net/supplier_management`)  
**Backend Port:** 5000  
**Node.js:** v22.15.0

---

## Backend Unit Tests

**Suite:** `tests/unit/supplierStateMachine.test.js` + `tests/unit/supplierRules.test.js`  
**Runner:** Jest  
**Command:** `cd backend && npm test:unit`

```
PASS tests/unit/supplierRules.test.js
PASS tests/unit/supplierStateMachine.test.js

Test Suites: 2 passed, 2 total
Tests:       24 passed, 24 total
Time:        ~2s
```

### Unit Test Cases

**supplierStateMachine — nextStatus**
| Test | Result |
|------|--------|
| DRAFT + submit → PENDING_APPROVAL | ✅ PASS |
| PENDING_APPROVAL + approve → APPROVED | ✅ PASS |
| PENDING_APPROVAL + reject → REJECTED | ✅ PASS |
| DRAFT + approve → INVALID_STATUS_TRANSITION | ✅ PASS |
| DRAFT + reject → INVALID_STATUS_TRANSITION | ✅ PASS |
| PENDING_APPROVAL + submit → INVALID_STATUS_TRANSITION | ✅ PASS |
| APPROVED + submit → INVALID_STATUS_TRANSITION | ✅ PASS |
| APPROVED + approve → INVALID_STATUS_TRANSITION | ✅ PASS |
| APPROVED + reject → INVALID_STATUS_TRANSITION | ✅ PASS |
| REJECTED + submit → INVALID_STATUS_TRANSITION | ✅ PASS |
| REJECTED + approve → INVALID_STATUS_TRANSITION | ✅ PASS |
| REJECTED + reject → INVALID_STATUS_TRANSITION | ✅ PASS |
| DRAFT + nonexistent → INVALID_STATUS_TRANSITION | ✅ PASS |

**supplierRules — assertNotSelfApproval**
| Test | Result |
|------|--------|
| throws SELF_APPROVAL_NOT_ALLOWED when createdBy === actingUserId | ✅ PASS |
| does not throw when createdBy !== actingUserId | ✅ PASS |

**supplierRules — assertRejectionReasonProvided**
| Test | Result |
|------|--------|
| throws REJECTION_REASON_REQUIRED on empty string | ✅ PASS |
| throws REJECTION_REASON_REQUIRED on whitespace-only string | ✅ PASS |
| throws REJECTION_REASON_REQUIRED on undefined | ✅ PASS |
| does not throw when reason has meaningful content | ✅ PASS |

**supplierRules — normalizeVatId**
| Test | Result |
|------|--------|
| trims leading and trailing whitespace | ✅ PASS |
| converts to uppercase | ✅ PASS |
| trims AND uppercases together | ✅ PASS |
| already-normalized value is unchanged | ✅ PASS |

---

## Backend Integration Tests

**Suite:** `tests/integration/supplierApi.test.js`  
**Runner:** Jest + Supertest + mongodb-memory-server  
**Command:** `cd backend && npm test`

```
PASS tests/integration/supplierApi.test.js

Test Suites: 1 passed, 1 total
Tests:       11 passed, 11 total
Time:        ~9s
```

### Integration Test Cases

**Duplicate VAT (case/whitespace variants)**
| Test | Result |
|------|--------|
| Exact duplicate → 409 VAT_ID_ALREADY_EXISTS | ✅ PASS |
| Lowercase variant → 409 VAT_ID_ALREADY_EXISTS | ✅ PASS |
| Whitespace variant → 409 VAT_ID_ALREADY_EXISTS | ✅ PASS |

**Self-approval blocked**
| Test | Result |
|------|--------|
| Creator approve own supplier → 403 SELF_APPROVAL_NOT_ALLOWED | ✅ PASS |

**Full happy-path: create → submit → approve**
| Test | Result |
|------|--------|
| DRAFT → PENDING_APPROVAL → APPROVED with approvedBy set | ✅ PASS |

**Reject without reason**
| Test | Result |
|------|--------|
| Whitespace-only reason → 400 VALIDATION_ERROR | ✅ PASS |
| Missing reason field → 400 VALIDATION_ERROR | ✅ PASS |

**Invalid status transitions on terminal states**
| Test | Result |
|------|--------|
| APPROVED → approve again → 409 INVALID_STATUS_TRANSITION | ✅ PASS |
| REJECTED → reject again → 409 INVALID_STATUS_TRANSITION | ✅ PASS |

**Unknown user**
| Test | Result |
|------|--------|
| Missing X-User-Id → 401 UNKNOWN_USER | ✅ PASS |
| Unknown X-User-Id value → 401 UNKNOWN_USER | ✅ PASS |

**Full reject happy-path**
| Test | Result |
|------|--------|
| DRAFT → PENDING → REJECTED with rejectedBy/rejectionReason set | ✅ PASS |

---

## Backend Total

```
Test Suites: 3 passed, 3 total
Tests:       35 passed, 35 total
Snapshots:   0 total
Time:        10.713 s
```

---

## Frontend Tests

**Suite:** `src/tests/SupplierForm.test.jsx` + `src/tests/ApprovalActions.test.jsx` + `src/tests/SupplierTable.test.jsx`  
**Runner:** Vitest + React Testing Library  
**Command:** `cd frontend && npm test`

```
✓ src/tests/ApprovalActions.test.jsx (7 tests)
✓ src/tests/SupplierTable.test.jsx (3 tests)
✓ src/tests/SupplierForm.test.jsx (4 tests)

Test Files: 3 passed (3)
Tests:      14 passed (14)
Time:       ~19s
```

### Frontend Test Cases

**SupplierForm**
| Test | Result |
|------|--------|
| Empty fields → validation errors shown, onSubmit NOT called | ✅ PASS |
| Invalid email → email validation error shown | ✅ PASS |
| Valid fields → onSubmit called with trimmed values | ✅ PASS |
| Server error banner shown without resetting form (FE-03) | ✅ PASS |

**ApprovalActions — PENDING_APPROVAL status**
| Test | Result |
|------|--------|
| Creator sees note, NO approve/reject buttons | ✅ PASS |
| Non-creator sees both Approve and Reject buttons | ✅ PASS |
| Reject button disabled while reason textarea is empty | ✅ PASS |

**ApprovalActions — DRAFT status**
| Test | Result |
|------|--------|
| Creator sees "Submit for Approval" button | ✅ PASS |
| Non-creator in DRAFT: renders nothing | ✅ PASS |

**ApprovalActions — Terminal states**
| Test | Result |
|------|--------|
| APPROVED status: renders nothing | ✅ PASS |
| REJECTED status: renders nothing | ✅ PASS |

**SupplierTable**
| Test | Result |
|------|--------|
| Renders all supplier rows with correct data | ✅ PASS |
| Status badges display correct text | ✅ PASS |
| Empty supplier list: no data rows | ✅ PASS |

---

## Manual Scenario Test Results

**Verified via:** `node scripts/verify-scenarios-mem.js` (in-memory MongoDB, no live server required)  
**All 21 checks passed, 0 failed**

| Scenario | Description | Result |
|----------|-------------|--------|
| 1 | Successfully create a supplier (DRAFT, createdBy=user-anna) | ✅ PASS |
| 2 (exact) | Prevent duplicate VAT ID — exact match | ✅ PASS |
| 2 (lowercase) | Prevent duplicate VAT ID — lowercase variant | ✅ PASS |
| 2 (whitespace) | Prevent duplicate VAT ID — whitespace-padded variant | ✅ PASS |
| 3 | Submit for approval (DRAFT → PENDING_APPROVAL) | ✅ PASS |
| 4 | Approve by different user Max (PENDING_APPROVAL → APPROVED, approvedBy=user-max) | ✅ PASS |
| 5 | Self-approval blocked at backend level — no frontend needed | ✅ PASS |
| 5 (reject) | Self-reject also blocked (creator cannot reject own supplier) | ✅ PASS |
| 6a | Reject with empty reason blocked (400 VALIDATION_ERROR) | ✅ PASS |
| 6b | Reject with whitespace-only reason blocked (400 VALIDATION_ERROR) | ✅ PASS |
| 6c | Reject with missing reason field blocked (400 VALIDATION_ERROR) | ✅ PASS |
| 7a | APPROVED → approve again blocked (409 INVALID_STATUS_TRANSITION) | ✅ PASS |
| 7b | PENDING_APPROVAL → submit again blocked (409 INVALID_STATUS_TRANSITION) | ✅ PASS |
| 7c | DRAFT → approve (skipping submit) blocked (409 INVALID_STATUS_TRANSITION) | ✅ PASS |
| 8a | Missing X-User-Id header → 401 UNKNOWN_USER | ✅ PASS |
| 8b | Validation error → 400 VALIDATION_ERROR with code in response | ✅ PASS |
| 8c | Unknown supplier ID → 404 SUPPLIER_NOT_FOUND | ✅ PASS |
| 8d | Invalid ObjectId format → 404 SUPPLIER_NOT_FOUND (CastError handled) | ✅ PASS |
| REJ | Full reject happy-path (REJECTED, rejectedBy, rejectionReason set) | ✅ PASS |
| USR | GET /api/users returns Anna and Max | ✅ PASS |
| HLT | GET /health returns `{"status":"ok"}` | ✅ PASS |

---

## Atlas Connection Evidence

```
MongoDB connected: supplier_management   ← logged on backend start
Server running on port 5000
```

Seed run result:
```
MongoDB connected: supplier_management
Seeded 4 demo suppliers.
```

---

## Summary

| Category | Tests | Passed | Failed |
|----------|-------|--------|--------|
| Backend Unit | 24 | 24 | 0 |
| Backend Integration | 11 | 11 | 0 |
| Frontend Component | 14 | 14 | 0 |
| **Total Automated** | **49** | **49** | **0** |
| Manual Scenarios | 21 | 21 | 0 |
| **Grand Total** | **70** | **70** | **0** |
