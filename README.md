# Supplier Management System

A full-stack MERN application implementing a two-actor supplier approval workflow with a four-eyes rule.

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Local Setup](#local-setup)
3. [Running the App](#running-the-app)
4. [Running Tests](#running-tests)
5. [API Reference](#api-reference)
6. [Business Rules](#business-rules)
7. [Explicit Assumptions](#explicit-assumptions)
8. [Known Limitations](#known-limitations)
9. [What I'd Improve for Production](#what-id-improve-for-production)
10. [Intentionally Cut for 24-Hour Build](#intentionally-cut-for-24-hour-build)

---

## Architecture Overview

```
supplier-management/
├── backend/          Express API (Node.js + MongoDB/Mongoose)
│   ├── src/
│   │   ├── domain/         Pure business logic (state machine, rules) — no I/O
│   │   ├── services/       Orchestration layer — calls domain + repository
│   │   ├── repositories/   All Mongoose queries isolated here
│   │   ├── controllers/    HTTP layer only — parses req, calls service, formats res
│   │   ├── routes/         Express router — wires middleware + controllers
│   │   ├── middleware/      currentUser, errorHandler, validateRequest
│   │   ├── validation/     Joi schemas for request bodies
│   │   ├── models/         Mongoose schema (Supplier)
│   │   └── errors/         AppError custom class
│   └── tests/
│       ├── unit/           Pure domain tests (no DB, no HTTP)
│       └── integration/    Supertest + mongodb-memory-server
└── frontend/         React (Vite) SPA
    └── src/
        ├── api/            All HTTP calls (supplierApi.js)
        ├── context/        UserContext — active user global state
        ├── hooks/          useSuppliers — data fetching + state
        ├── pages/          SupplierOverviewPage, CreateSupplierPage, SupplierDetailPage
        ├── components/     SupplierTable, SupplierForm, ApprovalActions, badges, states
        ├── validation/     Client-side form validation (UX only — backend is authoritative)
        └── tests/          Vitest + React Testing Library
```

**Layering rule:** UI → Hook/Service → Repository/API-client. No layer skips.

**State machine:**
```
DRAFT --submit--> PENDING_APPROVAL --approve--> APPROVED
                        |
                        +--reject(reason)--> REJECTED
```
`APPROVED` and `REJECTED` are terminal — no further transitions.

---

## Local Setup

### Prerequisites
- Node.js v18+
- MongoDB running locally on `mongodb://localhost:27017`

### 1. Clone & configure

```bash
# Copy and edit backend env
cp backend/.env.example backend/.env
# Default values work for local development — no changes needed

# Copy frontend env (optional — DEV mode auto-uses localhost:3001)
cp frontend/.env.example frontend/.env
```

### 2. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend (from project root)
cd frontend && npm install
```

### 3. Seed demo data (optional but recommended)

```bash
cd backend
npm run seed
```

This inserts 4 sample suppliers (one of each status: DRAFT, PENDING_APPROVAL, APPROVED, REJECTED). Safe to re-run — skips if data already exists.

---

## Running the App

Open **two terminals** from the project root:

**Terminal 1 — Backend**
```bash
cd backend
npm run dev
# API listens on http://localhost:5000
# GET http://localhost:5000/health  →  { "status": "ok" }
```

**Terminal 2 — Frontend**
```bash
cd frontend
npm run dev
# App opens at http://localhost:5173
```

---

## Running Tests

### Backend (Jest + Supertest + mongodb-memory-server)

```bash
cd backend
npm test
```

- **Unit tests** (`tests/unit/`): state machine transitions (all valid + all invalid pairs), self-approval rule, rejection-reason rule, VAT normalization — **5 test groups, 28 assertions**
- **Integration tests** (`tests/integration/`): duplicate VAT (3 case/whitespace variants), self-approval blocked, full happy-path create→submit→approve — **3 test groups**

### Frontend (Vitest + React Testing Library)

```bash
cd frontend
npm test
```

- `SupplierForm`: empty-field validation, email validation, successful submission, server error banner without resetting form — **4 tests**
- `ApprovalActions`: self-approval gating, approve/reject visibility, reject disabled while reason empty, DRAFT/terminal states — **7 tests**
- `SupplierTable`: renders supplier rows, status badges, empty list — **3 tests**

---

## API Reference

Base URL: `http://localhost:5000/api`

| Method | Path | Auth Header | Description |
|--------|------|-------------|-------------|
| GET | `/suppliers` | No | List all suppliers |
| GET | `/suppliers/:id` | No | Get single supplier |
| POST | `/suppliers` | `X-User-Id` | Create supplier (DRAFT) |
| POST | `/suppliers/:id/submit` | `X-User-Id` | DRAFT → PENDING_APPROVAL |
| POST | `/suppliers/:id/approve` | `X-User-Id` | PENDING_APPROVAL → APPROVED |
| POST | `/suppliers/:id/reject` | `X-User-Id` | PENDING_APPROVAL → REJECTED |
| GET | `/users` | No | List static users |
| GET | `/health` | No | Health check |

**Error shape (all errors):**
```json
{ "code": "SELF_APPROVAL_NOT_ALLOWED", "message": "The creator of a supplier cannot approve their own supplier." }
```

| Code | HTTP | Trigger |
|------|------|---------|
| `VALIDATION_ERROR` | 400 | Missing/invalid field |
| `VAT_ID_ALREADY_EXISTS` | 409 | Duplicate VAT ID |
| `SUPPLIER_NOT_FOUND` | 404 | Unknown `:id` |
| `INVALID_STATUS_TRANSITION` | 409 | Action invalid for current status |
| `SELF_APPROVAL_NOT_ALLOWED` | 403 | Creator attempting approve/reject |
| `REJECTION_REASON_REQUIRED` | 400 | Missing/empty reason on reject |
| `UNKNOWN_USER` | 401 | Missing/invalid `X-User-Id` header |

---

## Business Rules

All rules enforced **server-side only** (backend is authoritative — frontend is UX guidance):

1. **Four-eyes rule:** `createdBy !== actingUserId` is required for approve and reject. The creator can never approve or reject their own supplier — enforced at the service layer, unbypassable via raw API calls.
2. **State machine:** Transitions are strictly validated before any other check. An approve attempt on an already-APPROVED supplier returns `INVALID_STATUS_TRANSITION`, not `SELF_APPROVAL_NOT_ALLOWED` — the state check runs first because it is the more fundamental precondition.
3. **VAT uniqueness:** Checked before insert in the service layer (returns clean `VAT_ID_ALREADY_EXISTS`) and backed by a Mongo unique index as a second line of defense.
4. **Rejection reason:** Required and must be non-whitespace. Validated at the service layer.
5. **VAT normalization:** `trim().toUpperCase()` is the single source of truth — applied on create, on lookup, and used by the unique index.

---

## Explicit Assumptions

These assumptions are carried verbatim from the design blueprint:

- **No real authentication.** Active user is simulated via the `X-User-Id` header (backend) and React Context (frontend). The two static users are `user-anna` (Requester) and `user-max` (Approver).
- **Role is UI-only guidance.** The backend does not reject an approve action solely because the acting user has `role: "REQUESTER"`. The only hard server-side check is the four-eyes `createdBy !== actingUserId` rule. This means Anna can technically approve a supplier she did not create if called directly via API — which is intentional per spec ("effective even without the frontend" means the four-eyes rule, not role-gating).
- **VAT ID uniqueness** is case-insensitive and whitespace-trimmed. `de123` and `DE123 ` are treated as the same VAT ID.
- **No Redux/state library.** React Context + `useSuppliers` hook is sufficient at this scope.
- **In-memory MongoDB** (`mongodb-memory-server`) is used for integration tests. The running application uses real MongoDB via `MONGO_URI`.
- **No draft-saving of rejection reason.** Navigating away from a PENDING_APPROVAL supplier discards any typed rejection reason. This is acceptable at this scope.
- **No retry limit or backoff** on the Retry button in `ErrorState`. A human clicking retry repeatedly is acceptable UX at this scope.
- **`autoIndex: true`** (Mongoose default) is left enabled. The unique VAT index is created automatically on first connection. This is acceptable for a demo/development build; production would run index creation as a separate migration step.

---

## Known Limitations

- No rate limiting — noted as a production readiness gap.
- No real auth/sessions — `X-User-Id` header can be set to any known user ID.
- No pagination on the supplier list.
- No edit/update capability for suppliers after creation.
- Rejection reason textarea state is lost on navigation (noted above as explicit assumption).
- Free-tier deployment (Render) sleeps after inactivity — first request after idle takes ~30–50 seconds.

---

## What I'd Improve for Production

- **Real authentication** (e.g. JWT + refresh tokens, or OAuth via a provider).
- **Role-based access control** enforced server-side — currently role is UI-only.
- **Rate limiting** (e.g. `express-rate-limit`) on all mutating endpoints.
- **Audit log** — persist a history of every status transition (who did what, when) in a separate collection.
- **Pagination** on `GET /suppliers` with cursor-based or offset pagination.
- **Atlas network access** scoped to known IPs rather than `0.0.0.0/0`.
- **Index creation as explicit migration** rather than relying on `autoIndex`.
- **CI/CD pipeline** — GitHub Actions running tests on every push, with branch protection.
- **Structured logging** (e.g. `pino`) replacing `console.error`.
- **OpenAPI/Swagger spec** generated from the route definitions.
- **Edit workflow** — allow DRAFT suppliers to be updated before submission.
- **Optimistic UI updates** on the frontend for faster perceived performance.

---

## Intentionally Cut for 24-Hour Build

| Item | Why cut | How to add back |
|------|---------|-----------------|
| MongoDB Atlas | Zero setup time saved — swap `MONGO_URI` in `.env` to an Atlas SRV string, no code changes required | See `backend/.env.example` |
| Render + Vercel deployment | Local demo meets requirement; deployment is "nice to have" | Push to GitHub, create Render web service (backend) + Vercel project (frontend), set env vars in dashboards |
| Husky / lint-staged | Pre-commit hooks not worth setup time in 24h | `npm install --save-dev husky lint-staged` + configure in `package.json` |
| Morgan request logging | Single `console.error` in error handler is sufficient for demo | `npm install morgan` + `app.use(morgan('dev'))` in `app.js` |
| Additional optional tests | Core test coverage achieved; extra tests beyond scope | Add to `tests/integration/` and `src/tests/` following existing patterns |

---

## Demo Walkthrough (2 minutes)

This sequence exercises every business rule:

1. **As Anna:** Create a new supplier → observe DRAFT status
2. **As Anna:** Submit for approval → observe PENDING_APPROVAL
3. **As Anna (still):** Attempt to approve → blocked ("You created this supplier…")
4. **Switch to Max:** Approve → supplier becomes APPROVED
5. **As Anna:** Attempt to create another supplier with the same VAT ID → `409 VAT_ID_ALREADY_EXISTS`
6. **As Anna:** Create a different supplier, submit → attempt to reject without a reason → Reject button stays disabled
7. **As Max:** Reject with a reason → supplier becomes REJECTED; reason is displayed read-only

---

*Built as a 24-hour MERN stack coding challenge. All business rules enforced server-side; frontend provides UX guidance only.*
