# HANDOFF.md — Supplier Management System

## Current Status
- **Phase:** ALL PHASES COMPLETE ✅
- **Last Updated:** 2025-01-30
- **Overall Progress:** 100% — all CORE items complete, Atlas connected, all tests passing

---

## Completed Work

### Phase 1 — Backend Foundation ✅
- Express app (`app.js` + `server.js`) with Helmet, CORS (multi-origin), 10kb body limit
- MongoDB Atlas connection via `config/db.js` — reads `MONGO_URI`, fails fast
- `Supplier` Mongoose schema with all fields per blueprint Section 3.1, unique VAT index
- `AppError` custom class `{ code, statusCode, message }`
- `currentUser` middleware — validates `X-User-Id`, returns `401 UNKNOWN_USER` if missing/invalid
- `errorHandler` — maps AppError + CastError + Mongo 11000 → structured `{ code, message }`
- `validateRequest(schema)` Joi middleware
- Static users `{ user-anna, user-max }` in `src/utils/seedUsers.js`
- `GET /health` → `{ status: "ok" }`
- `npm run seed` → inserts 4 demo suppliers (one per status), idempotent

### Phase 2 — Backend Domain & Service Layer ✅
- `domain/supplierStateMachine.js` — `nextStatus(status, action)`, throws `INVALID_STATUS_TRANSITION`
- `domain/supplierRules.js` — `assertNotSelfApproval`, `assertRejectionReasonProvided`, `normalizeVatId`
- `repositories/supplierRepository.js` — `findAll`, `findById`, `findByVatId`, `create`, `updateById`
- `services/supplierService.js` — correct check order: status → self-approval → reason
- `controllers/supplierController.js` — thin HTTP layer for all 7 endpoints
- `routes/supplierRoutes.js` — all 6 supplier + `/users` routes with middleware
- `validation/supplierSchemas.js` — Joi schemas for create and reject
- `scripts/verify-scenarios-mem.js` — automated scenario verification (no live server needed)

### Phase 2b — Backend Tests ✅ — 35 tests, 3 suites, all pass
- `tests/unit/supplierStateMachine.test.js` — 13 tests (3 valid + 10 invalid transitions)
- `tests/unit/supplierRules.test.js` — 11 tests (assertNotSelfApproval, assertRejectionReasonProvided, normalizeVatId)
- `tests/integration/supplierApi.test.js` — 11 integration tests:
  - Duplicate VAT (exact, lowercase, whitespace) → `409 VAT_ID_ALREADY_EXISTS`
  - Self-approval → `403 SELF_APPROVAL_NOT_ALLOWED`
  - Full happy-path create→submit→approve
  - Reject without reason (whitespace, missing) → `400 VALIDATION_ERROR`
  - Terminal state transitions → `409 INVALID_STATUS_TRANSITION`
  - Missing/unknown X-User-Id → `401 UNKNOWN_USER`
  - Full reject happy-path → `REJECTED` with `rejectedBy`/`rejectionReason`

### Phase 3 — Frontend Data Layer & Shell ✅
- Vite + React scaffold; `constants/users.js`; `context/UserContext.jsx`; `useUser()` hook
- `api/supplierApi.js` — 7 API functions, normalized `{ code, message }` errors
- `hooks/useSuppliers.js` — `{ suppliers, isLoading, error, refetch }`, single `refetch` reference
- `App.jsx` — BrowserRouter + Layout shell + all routes
- `main.jsx` — React root mount

### Phase 4 — Frontend Screens, Forms & Validation ✅
- `UserSwitcher.jsx` — `<select>` + label + role badge, updates UserContext immediately
- `SupplierStatusBadge.jsx` — color + text label per status (accessible)
- `SupplierTable.jsx` — row-click navigation, keyboard accessible (`tabIndex`, `onKeyDown`)
- `SupplierForm.jsx` — controlled form, per-field validation, `aria-invalid`/`aria-describedby`, server error banner preserved on error (FE-03)
- `ApprovalActions.jsx` — full state/role gating per blueprint Section 6.5, rejection reason textarea, Reject disabled until non-empty
- `LoadingState.jsx`, `ErrorState.jsx` (with retry), `EmptyState.jsx`
- `SupplierOverviewPage.jsx`, `CreateSupplierPage.jsx`, `SupplierDetailPage.jsx`
- `validation/supplierFormValidation.js` — client-side validation
- `styles/index.css` — complete stylesheet

### Phase 5 — Frontend Tests ✅ — 14 tests, 3 suites, all pass
- `SupplierForm.test.jsx` — 4 tests (empty validation, email, valid submit, server error banner)
- `ApprovalActions.test.jsx` — 7 tests (self-approval note, button visibility, reject disabled, DRAFT, terminal)
- `SupplierTable.test.jsx` — 3 tests (rows, status badges, empty list)

### Documentation ✅
- `README.md` — setup, run, test, API reference, business rules, assumptions, limitations, production improvements
- `TEST_EVIDENCE.md` — full test output + 21-scenario manual verification results
- `HANDOFF.md` — this file
- `backend/.env.example` + `frontend/.env.example` — templates
- `backend/.eslintrc.json` — ESLint config

### Atlas / Database ✅
- Connected to `cluster0.rniikyg.mongodb.net/supplier_management`
- Backend PORT changed to **5000**
- 4 demo suppliers seeded (DRAFT, PENDING_APPROVAL, APPROVED, REJECTED)

### Git ✅ — 10 commits following Section 14.3 pattern
```
3f4bec9 test(frontend): component tests for form validation and approval gating
a1ed63f chore: Atlas MongoDB connection (PORT=5000), seed data, lock files
2b1bba3 test(frontend): component tests for form validation and approval gating
b455af6 feat(frontend): create supplier form, detail page, approval actions gating
10117a4 feat(frontend): scaffold app shell, user context, api client, routing
73cbcce docs: README with setup, architecture, assumptions, limitations
652adf2 test(backend): add integration tests + scenario verification
da73d11 feat(frontend): supplier overview page with loading/empty/error states
13d4a83 feat(backend): implement supplier service, repository, controllers, routes
8641b58 feat(backend): scaffold express app, db connection, error middleware
```

---

## Test Summary

| Suite | Tests | Status |
|-------|-------|--------|
| Backend Unit (state machine) | 13 | ✅ All pass |
| Backend Unit (rules) | 11 | ✅ All pass |
| Backend Integration | 11 | ✅ All pass |
| Frontend SupplierForm | 4 | ✅ All pass |
| Frontend ApprovalActions | 7 | ✅ All pass |
| Frontend SupplierTable | 3 | ✅ All pass |
| **Total Automated** | **49** | ✅ **All pass** |
| Manual Scenarios | 21 | ✅ All pass |

---

## Definition of Done — Checklist (Section 14.4)

### Phase 1
- [x] `npm start` boots backend
- [x] Connects to MongoDB Atlas
- [x] `GET /health` returns 200
- [x] `GET /api/users` returns Anna and Max

### Phase 2
- [x] Every endpoint in Section 4 works via automated tests
- [x] All Section 8.1 unit tests pass (5 groups, 13+11=24 tests)
- [x] 3+ integration tests pass (11 total)
- [x] Rules enforced server-side — verified via `verify-scenarios-mem.js` (21/21)

### Phase 3
- [x] Frontend boots (Vite dev server)
- [x] Lists real suppliers from live Atlas API
- [x] User switcher updates `X-User-Id` on subsequent calls

### Phase 4
- [x] All 8 spec scenarios reproduced (verified via `verify-scenarios-mem.js`)

### Phase 5
- [x] All frontend tests pass (14/14)
- [x] Accessibility: labels, aria-invalid, aria-describedby, disabled attribute, status text+color
- [x] README complete with all required sections
- [x] Assumptions log included

---

## Environment Status
- **Backend:** Run with `cd backend && npm run dev` → PORT 5000
- **Frontend:** Run with `cd frontend && npm run dev` → http://localhost:5173
- **Database:** MongoDB Atlas — `cluster0.rniikyg.mongodb.net/supplier_management` ✅ Connected

---

## Deployed URL
Not deployed to Render/Vercel — per Section 0.1 this is OPTIONAL and Atlas + local demo satisfies requirements.

---

## Known Issues / Limitations
- `frontend/.env` committed (contains only `VITE_API_BASE_URL=http://localhost:5000/api` — no secrets)
- `backend/.env` not committed (gitignored) — contains Atlas credentials
- Vitest v4 requires `pool: 'vmThreads'` on Windows — configured in `vite.config.js`
- No rate limiting (documented as known limitation in README)
- No pagination on supplier list (documented)
- Rejection reason state lost on navigation (documented)

---

## How to Run (Quick Reference)

```bash
# 1. Backend
cd backend
npm install
npm run dev          # → http://localhost:5000
npm run seed         # (once) populate 4 demo suppliers
npm test             # run all 35 backend tests

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev          # → http://localhost:5173
npm test             # run all 14 frontend tests

# 3. Scenario verification (no live server needed)
cd backend
node scripts/verify-scenarios-mem.js   # → 21/21 pass
```

---

## Demo Walkthrough (2 minutes)
1. **As Anna:** Create supplier → DRAFT
2. **As Anna:** Submit → PENDING_APPROVAL
3. **As Anna (still):** Try to approve → blocked ("You created this supplier…")
4. **Switch to Max:** Approve → APPROVED, `approvedBy=user-max`
5. **As Anna:** Create another with same VAT → `409 VAT_ID_ALREADY_EXISTS`
6. **As Anna:** New supplier → submit → try reject without reason → Reject button stays disabled
7. **As Max:** Reject with reason → REJECTED, reason displayed read-only
8. **Direct API call (no frontend):** `POST .../approve` with `X-User-Id: user-anna` on Anna's supplier → `403 SELF_APPROVAL_NOT_ALLOWED` ← proves backend enforces rules

---

## Notes for Next Session
- Atlas is fully configured — no changes needed to database
- All OPTIONAL items (Render + Vercel deployment) remain available if needed
- `backend/scripts/verify-scenarios-mem.js` can be used any time to re-verify all 8 scenarios without a running server
- `.gitignore` covers `node_modules/`, `*.env`, `*.log` — `backend/.env` must be recreated from `.env.example`
