# MASTER BLUEPRINT
## Supplier Management & Approval Workflow — MERN Stack Implementation

**Audience:** AI code agents executing this build autonomously
**Stack:** MongoDB, Express, React, Node.js (MERN)
**Source spec:** Supplier Management Coding Challenge (Frontend + Full-Stack scenarios, combined)
**Time reference:** This build is timeboxed to **24 hours total**. Section 0.1 below defines what is CORE (must ship) vs OPTIONAL (cut without hesitation if time is short).

---

## 0.1 Scope Guardrails (24-Hour Build)

Everything in this blueprint is still the reference architecture, but not everything is equally urgent. Treat this table as the priority filter — build top to bottom, stop adding OPTIONAL items the moment time gets tight.

| Item | Status | Note |
|---|---|---|
| Local MongoDB (not Atlas) | **CORE** | `mongodb://localhost:27017` — zero setup/network config, works instantly |
| MongoDB Atlas | **OPTIONAL** | Only if there's spare time near the end and a live-hosted demo is wanted. Section 12 is written as a drop-in upgrade — swapping the `MONGO_URI` value is the only code change needed |
| Render + Vercel deployment | **OPTIONAL** | Demo locally (`npm run dev` both apps) unless there's clearly time left over. Section 13 stays as reference for later |
| Backend unit tests (state machine + rules) | **CORE** | These are pure functions, fast to write, and directly prove the four-eyes/transition rules work — highest value per minute |
| Backend integration tests | **REDUCE** | Write 3, not 6+: (1) duplicate VAT rejected, (2) self-approval rejected, (3) full happy-path create→submit→approve. Skip the rest unless time allows |
| Frontend component tests | **REDUCE** | Write 2–3 covering form validation and approval-action gating; skip the rest |
| Husky + lint-staged | **CUT** | Skip entirely. Run ESLint/Prettier manually if at all |
| Morgan / request logging | **CUT** | A single `console.log` line in the error handler is enough; skip a logging middleware |
| Helmet, body size limit | **KEEP** | Both are one line each, cheap enough to keep even under time pressure |
| README | **CORE** | Non-negotiable — this is graded/demoed from the README |

**Rule of thumb for the agent:** if a decision comes down to "polish an OPTIONAL item" vs "move to the next CORE item," always move to the next CORE item. A fully working core workflow with no deployment beats a partially working workflow with a live URL.

---

## 0. How to Use This Document

This is the single source of truth for structure, data contracts, and business logic. Agents should:
1. Not invent field names, status values, or route paths that deviate from Section 3–4.
2. Implement business rules **only** in the backend service/domain layer (Section 5) — never trust the frontend for rule enforcement.
3. Follow the phase order in Section 9 — each phase has a defined handoff contract so downstream agents don't block on ambiguity.
4. Treat anything marked `[ASSUMPTION]` as a decision already made — do not re-litigate it, just implement it and note it in the README.

---

## 1. System Overview

A two-actor internal workflow tool:

- **Requester** creates a Supplier record (status `DRAFT`), edits it, and submits it for approval.
- **Approver** reviews `PENDING_APPROVAL` suppliers and either approves or rejects them (rejection requires a reason).
- **Four-eyes rule:** the creator of a supplier can never approve/reject their own record — enforced server-side, unbypassable via direct API calls.
- No real authentication. Active user is simulated and sent with every mutating request.

```
DRAFT --submit--> PENDING_APPROVAL --approve--> APPROVED
                        |
                        +--reject(reason)--> REJECTED
```

`APPROVED` and `REJECTED` are terminal states. No further transitions are permitted from them.

---

## 2. Repository Structure

Monorepo, two top-level apps, shared types isolated for clarity (no build-tool coupling required — plain JS/TS duplication or a shared `types` package is acceptable).

```
supplier-management/
├── README.md
├── .env.example
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── server.js                  # entrypoint, starts express app
│   │   ├── app.js                     # express app config, middleware, routes mount
│   │   ├── config/
│   │   │   └── db.js                  # mongoose connection
│   │   ├── models/
│   │   │   └── Supplier.js            # mongoose schema
│   │   ├── domain/
│   │   │   ├── supplierStateMachine.js   # allowed transitions, pure logic
│   │   │   └── supplierRules.js          # four-eyes, VAT uniqueness, validation orchestration
│   │   ├── controllers/
│   │   │   └── supplierController.js  # HTTP layer only — parses req, calls service, formats res
│   │   ├── services/
│   │   │   └── supplierService.js     # business orchestration, calls domain + repository
│   │   ├── repositories/
│   │   │   └── supplierRepository.js  # all Mongoose queries isolated here
│   │   ├── routes/
│   │   │   └── supplierRoutes.js
│   │   ├── middleware/
│   │   │   ├── currentUser.js         # reads X-User-Id header, attaches req.user
│   │   │   ├── errorHandler.js        # central error -> HTTP mapping
│   │   │   └── validateRequest.js     # request body schema validation
│   │   ├── errors/
│   │   │   └── AppError.js            # custom error class carrying { code, statusCode, message }
│   │   ├── validation/
│   │   │   └── supplierSchemas.js     # Joi/Zod schemas for create/reject payloads
│   │   └── utils/
│   │       └── seedUsers.js           # static Anna/Max user definitions
│   └── tests/
│       ├── unit/
│       │   ├── supplierStateMachine.test.js
│       │   └── supplierRules.test.js
│       └── integration/
│           └── supplierApi.test.js
│
├── frontend/
│   ├── package.json
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── api/
│   │   │   └── supplierApi.js         # ALL fetch/axios calls isolated here (data-access layer)
│   │   ├── context/
│   │   │   └── UserContext.jsx        # active user (Anna/Max) global state
│   │   ├── hooks/
│   │   │   └── useSuppliers.js        # data fetching + local state + loading/error
│   │   ├── pages/
│   │   │   ├── SupplierOverviewPage.jsx
│   │   │   ├── CreateSupplierPage.jsx
│   │   │   └── SupplierDetailPage.jsx
│   │   ├── components/
│   │   │   ├── SupplierTable.jsx
│   │   │   ├── SupplierStatusBadge.jsx
│   │   │   ├── SupplierForm.jsx
│   │   │   ├── UserSwitcher.jsx
│   │   │   ├── ApprovalActions.jsx
│   │   │   ├── LoadingState.jsx
│   │   │   ├── ErrorState.jsx
│   │   │   └── EmptyState.jsx
│   │   ├── validation/
│   │   │   └── supplierFormValidation.js
│   │   ├── constants/
│   │   │   └── users.js               # Anna (requester), Max (approver)
│   │   └── styles/
│   │       └── (css modules or Tailwind config)
│   └── tests/
│       ├── SupplierForm.test.jsx
│       ├── ApprovalActions.test.jsx
│       └── SupplierTable.test.jsx
```

**Layering rule (both apps):** UI/Controller → Service/Hook → Repository/API-client → Store. No layer skips downward past the one directly beneath it.

---

## 3. Data Model

### 3.1 Mongoose Schema (`backend/src/models/Supplier.js`)

```js
const SupplierStatus = Object.freeze({
  DRAFT: "DRAFT",
  PENDING_APPROVAL: "PENDING_APPROVAL",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
});

const supplierSchema = new Schema({
  companyName:    { type: String, required: true, trim: true },
  vatId:          { type: String, required: true, trim: true, uppercase: true },
  country:        { type: String, required: true, trim: true },
  contactEmail:   { type: String, required: true, trim: true, lowercase: true },
  status:         { type: String, enum: Object.values(SupplierStatus), default: SupplierStatus.DRAFT },
  createdBy:      { type: String, required: true },      // userId
  createdAt:      { type: Date, default: Date.now },
  approvedBy:     { type: String, default: null },
  rejectedBy:     { type: String, default: null },
  rejectionReason:{ type: String, default: null },
  updatedAt:      { type: Date, default: Date.now },
}, { timestamps: false }); // explicit fields above, keep control over naming

// Uniqueness on normalized VAT ID — case-insensitive, whitespace-trimmed via pre-save hook + index
supplierSchema.index({ vatId: 1 }, { unique: true });
```

`[ASSUMPTION]` VAT ID uniqueness is enforced at the DB level (unique index) **and** re-checked in the service layer before insert, so the API can return a clean `VAT_ID_ALREADY_EXISTS` instead of a raw Mongo duplicate-key error.

### 3.2 Frontend Type Shape (JS object / JSDoc or TS interface, mirrors backend exactly)

```ts
interface Supplier {
  id: string;
  companyName: string;
  vatId: string;
  country: string;
  contactEmail: string;
  status: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  createdBy: string;
  createdAt: string;
  approvedBy?: string | null;
  rejectedBy?: string | null;
  rejectionReason?: string | null;
}
```

### 3.3 Users (static, no auth)

```js
// backend/src/utils/seedUsers.js and frontend/src/constants/users.js — MUST MATCH
const USERS = [
  { id: "user-anna", name: "Anna Requester", role: "REQUESTER" },
  { id: "user-max",  name: "Max Approver",   role: "APPROVER"  },
];
```

`[ASSUMPTION]` Roles are not strictly enforced against action type (e.g., nothing stops "Anna" from being sent as approver in a raw API call) — the **only** hard rule the backend enforces is `createdBy !== actingUserId` on approve/reject. This matches the spec's emphasis on four-eyes over role-gating. Role is used by the frontend to conditionally show/hide UI, but the backend does not reject an approval solely because the acting user's `role` is `REQUESTER` — only because they are the creator. Document this explicitly in the README as a stated assumption.

---

## 4. API Contract

Base path: `/api/suppliers`
Auth simulation: every mutating request requires header `X-User-Id: <userId>`. Missing/unknown user → `401 UNKNOWN_USER`.

| Method | Path | Purpose | Auth header required |
|---|---|---|---|
| GET | `/api/suppliers` | List all suppliers | No |
| GET | `/api/suppliers/:id` | Get one supplier | No |
| POST | `/api/suppliers` | Create supplier (status=DRAFT) | Yes |
| POST | `/api/suppliers/:id/submit` | DRAFT → PENDING_APPROVAL | Yes |
| POST | `/api/suppliers/:id/approve` | PENDING_APPROVAL → APPROVED | Yes |
| POST | `/api/suppliers/:id/reject` | PENDING_APPROVAL → REJECTED | Yes |
| GET | `/api/users` | List simulated users (for the user switcher) | No |

### 4.1 Request/Response Examples

**POST `/api/suppliers`**
```json
// Request
{
  "companyName": "Alpha AG",
  "vatId": "DE987654321",
  "country": "Germany",
  "contactEmail": "contact@alpha.example"
}
// Response 201
{
  "id": "665f...",
  "companyName": "Alpha AG",
  "vatId": "DE987654321",
  "country": "Germany",
  "contactEmail": "contact@alpha.example",
  "status": "DRAFT",
  "createdBy": "user-anna",
  "createdAt": "2026-08-17T10:00:00.000Z",
  "approvedBy": null,
  "rejectedBy": null,
  "rejectionReason": null
}
```

**POST `/api/suppliers/:id/reject`**
```json
// Request
{ "reason": "The provided VAT information could not be verified." }
// Response 200 -> updated supplier with status REJECTED, rejectedBy, rejectionReason set
```

**Error shape (all errors):**
```json
{ "code": "SELF_APPROVAL_NOT_ALLOWED", "message": "The creator of a supplier cannot approve their own supplier." }
```

### 4.2 Error Code → HTTP Status Map

| Code | HTTP | Trigger |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Missing/invalid field on create (or malformed reject payload) |
| `VAT_ID_ALREADY_EXISTS` | 409 | Duplicate VAT ID (normalized) |
| `SUPPLIER_NOT_FOUND` | 404 | `:id` doesn't exist |
| `INVALID_STATUS_TRANSITION` | 409 | Action not valid for current status |
| `SELF_APPROVAL_NOT_ALLOWED` | 403 | `createdBy === req.user.id` on approve/reject |
| `REJECTION_REASON_REQUIRED` | 400 | Empty/missing `reason` on reject |
| `UNKNOWN_USER` | 401 | Missing/invalid `X-User-Id` header |

All are thrown as `AppError(code, statusCode, message)` from the domain/service layer and caught centrally by `middleware/errorHandler.js`. Controllers never construct raw `res.status().json()` error bodies themselves.

---

## 5. Business Logic — Where It Lives

**Non-negotiable rule from the source spec: "Business rules must not be enforced only by the frontend."** This drives the layering below.

### 5.1 `domain/supplierStateMachine.js` (pure, no I/O, fully unit-testable)

```js
const TRANSITIONS = {
  DRAFT:             { submit: "PENDING_APPROVAL" },
  PENDING_APPROVAL:  { approve: "APPROVED", reject: "REJECTED" },
  APPROVED:          {},
  REJECTED:          {},
};

function nextStatus(currentStatus, action) {
  const next = TRANSITIONS[currentStatus]?.[action];
  if (!next) {
    throw new AppError(
      "INVALID_STATUS_TRANSITION", 409,
      `Cannot perform '${action}' on a supplier in status '${currentStatus}'.`
    );
  }
  return next;
}
```

### 5.2 `domain/supplierRules.js` (pure business rule checks, no DB)

- `assertNotSelfApproval(supplier, actingUserId)` → throws `SELF_APPROVAL_NOT_ALLOWED` if `supplier.createdBy === actingUserId`
- `assertRejectionReasonProvided(reason)` → throws `REJECTION_REASON_REQUIRED` if empty/whitespace-only after trim
- `normalizeVatId(vatId)` → `vatId.trim().toUpperCase()` (single source of truth for comparison — used on create AND on any future lookup)

### 5.3 `services/supplierService.js` (orchestration — calls repository + domain)

Pseudocode for the three critical operations:

```js
async function createSupplier(payload, actingUser) {
  const normalizedVat = normalizeVatId(payload.vatId);
  const existing = await repository.findByVatId(normalizedVat);
  if (existing) throw new AppError("VAT_ID_ALREADY_EXISTS", 409, ...);
  return repository.create({
    ...payload,
    vatId: normalizedVat,
    companyName: payload.companyName.trim(),
    contactEmail: payload.contactEmail.trim().toLowerCase(),
    status: "DRAFT",
    createdBy: actingUser.id,
  });
}

async function transitionSupplier(id, action, actingUser, extra = {}) {
  const supplier = await repository.findById(id);
  if (!supplier) throw new AppError("SUPPLIER_NOT_FOUND", 404, ...);

  const newStatus = nextStatus(supplier.status, action); // throws INVALID_STATUS_TRANSITION

  if (action === "approve" || action === "reject") {
    assertNotSelfApproval(supplier, actingUser.id);
  }
  if (action === "reject") {
    assertRejectionReasonProvided(extra.reason);
  }

  const patch = { status: newStatus, updatedAt: new Date() };
  if (action === "approve") patch.approvedBy = actingUser.id;
  if (action === "reject") { patch.rejectedBy = actingUser.id; patch.rejectionReason = extra.reason.trim(); }

  return repository.updateById(id, patch);
}
```

**Order of checks matters** (and must be tested in this order): status-transition validity → self-approval → rejection-reason presence. This ensures a self-approval attempt on an already-`APPROVED` supplier correctly returns `INVALID_STATUS_TRANSITION`, not `SELF_APPROVAL_NOT_ALLOWED` — the state machine check runs first because it's the most fundamental precondition.

### 5.4 Validation layer (`validation/supplierSchemas.js`)

Use Zod or Joi. Required on create: `companyName` (non-empty string), `vatId` (non-empty string), `country` (non-empty string), `contactEmail` (valid email format). All trimmed before validation runs, matching FE-02's "leading/trailing whitespace removed" requirement — **and** re-trimmed again server-side (never trust client trimming).

---

## 6. Frontend Architecture

### 6.1 State Management Approach

`[ASSUMPTION]` No Redux/Zustand needed at this scope. Use:
- **`UserContext`** (React Context) — holds `activeUser`, exposed via `useUser()` hook. Drives which action buttons render.
- **`useSuppliers` hook** — owns `{ suppliers, isLoading, error, refetch }`, wraps `api/supplierApi.js` calls. Pages consume this hook; no component calls `fetch` directly.
- Local component state (`useState`) only for form fields and inline validation errors.

### 6.2 Data-Access Layer (`api/supplierApi.js`)

Single file, all HTTP calls, always attaches `X-User-Id` from the active user context (passed in as an argument, not read from a global):

```js
export async function getSuppliers() { ... }
export async function getSupplier(id) { ... }
export async function createSupplier(payload, userId) { ... } // header attached here
export async function submitSupplier(id, userId) { ... }
export async function approveSupplier(id, userId) { ... }
export async function rejectSupplier(id, reason, userId) { ... }
```

Every function must:
1. Throw a normalized `{ code, message }` error object on non-2xx responses (parse the backend's error JSON) so components can branch on `error.code` if needed.
2. Never swallow errors silently.

### 6.3 App Shell & User Switcher (placement)

- `UserSwitcher` lives in a persistent top header/navbar, rendered once in `App.jsx` (or a `Layout` component wrapping all routes) — **not** re-rendered per page, so the active user is always visible regardless of which screen is open.
- Layout: `[Logo/Title "Supplier Management"] ............ [Acting as: (●) dropdown]`, right-aligned in the header.
- Visual implementation: a `<select>` (simplest, fully accessible by default) with the two static users as options, labeled with a visible `<label>` reading "Acting as:" — not a placeholder-only select. Example:
  ```jsx
  <label htmlFor="active-user-select">Acting as:</label>
  <select id="active-user-select" value={activeUser.id} onChange={handleChange}>
    <option value="user-anna">Anna Requester</option>
    <option value="user-max">Max Approver</option>
  </select>
  ```
- Next to the dropdown, render a small role badge (`Requester` / `Approver`) so it's visually unambiguous which permissions are active without reading the name — e.g. `Anna Requester [REQUESTER]`.
- Changing the dropdown updates `UserContext` immediately; it does not require a page reload, and any currently-open `SupplierDetailPage` re-evaluates `ApprovalActions` on the next render (since `activeUser` is read from context, not passed in as a one-time prop).
- `[ASSUMPTION]` No visual avatar/initials needed — text + role badge is sufficient at this scope.

### 6.4 Rejection Reason Field (UI specifics)

- **Where:** Inline within `ApprovalActions`, directly above the Approve/Reject buttons, only rendered when `supplier.status === "PENDING_APPROVAL"` and the active user is **not** the creator (i.e., exactly where Reject is actually usable — never shown on DRAFT or terminal-state suppliers, and never shown to the creator who can't act on it anyway).
- **Input type:** `<textarea>`, not a single-line `<input>` — rejection reasons are free-text explanations and may run longer than an input comfortably shows. 3 rows, `maxLength={500}` as a sane cap.
- **Visibility:** Always rendered (not hidden until Reject is clicked) so the user isn't surprised by a field appearing after they click a button — but the **Reject button itself is disabled** while the textarea is empty/whitespace-only, with a small helper text under the field: "A reason is required to reject."
- **Labeling:** `<label htmlFor="rejection-reason">Rejection reason</label>` above the textarea, `aria-required="true"`, and on a failed submit attempt (if the disabled-button guard is somehow bypassed, e.g. keyboard Enter) show the same inline error pattern as the create form (`aria-describedby` pointing at an error message, `aria-invalid="true"`).
- **State:** Local `useState` inside `ApprovalActions` (or a small child component) — reason text is not persisted anywhere until Reject succeeds; navigating away discards it, which is acceptable at this scope and should be noted as a known limitation ("no draft-saving of rejection reason").
- **After successful reject:** textarea unmounts along with the rest of `ApprovalActions` since the supplier is now in the terminal `REJECTED` state; the reason becomes read-only text under "Rejection reason:" in the detail view.

### 6.5 Pages & Components

**`SupplierOverviewPage`**
- Uses `useSuppliers()` → renders `LoadingState` / `ErrorState` (with retry — see Section 6.7) / `EmptyState` (no suppliers yet) / `SupplierTable`.
- `SupplierTable` renders company, VAT ID, `SupplierStatusBadge` (color-coded per status), creator. Row click → navigate to detail.
- "Create Supplier" button → `CreateSupplierPage`.

**`CreateSupplierPage`**
- Renders `SupplierForm` in create mode.
- On submit: client-side validate (required fields + email regex) via `validation/supplierFormValidation.js` → call `createSupplier`.
- On `VAT_ID_ALREADY_EXISTS` (or any 4xx): **keep form state intact**, show inline error near VAT ID field or a banner — do not reset the form (explicit FE-03 requirement).
- On success: redirect to overview, new supplier visible.

**`SupplierDetailPage`**
- Fetches single supplier by id.
- Renders full details + `SupplierStatusBadge`.
- Renders `ApprovalActions`, which is the role/state-gating component:

```jsx
function ApprovalActions({ supplier, activeUser, onSubmit, onApprove, onReject }) {
  const isCreator = supplier.createdBy === activeUser.id;

  if (supplier.status === "DRAFT" && isCreator) {
    return <button onClick={onSubmit}>Submit for Approval</button>;
  }

  if (supplier.status === "PENDING_APPROVAL") {
    if (isCreator) {
      return <p role="note">You created this supplier and cannot approve or reject it.</p>;
    }
    return (
      <>
        <RejectionReasonField />
        <button onClick={onReject}>Reject</button>
        <button onClick={onApprove}>Approve</button>
      </>
    );
  }

  return null; // APPROVED / REJECTED — no actions, terminal state
}
```

This single component is the UI's enforcement point for FE-04/05/06 and Scenario 4/5 — but it is **UX guidance only**; the backend re-enforces everything (Section 5), covering Scenario 5's "effective even without the frontend" requirement.

- Reject button disabled (or shows inline validation) until reason field is non-empty — mirrors backend `REJECTION_REASON_REQUIRED` but must not be the only line of defense. See Section 6.4 for the field's full UI spec.

### 6.6 Retry Behavior (`ErrorState` component)

Applies specifically to **GET requests** (list/detail fetches) — not to mutations, which have their own inline-error pattern (Section 6.3 of the create form, and the reject flow above).

- **What retry does:** calls the exact same fetch that just failed (`refetch()` from `useSuppliers()`, or the detail page's `fetchSupplier(id)`) — it is a literal re-attempt of the identical request, not a page reload and not a navigation.
- **State reset on retry click:** immediately clear the previous `error` state and set `isLoading = true` before the new request starts, so the UI transitions `ErrorState → LoadingState → (SupplierTable | ErrorState again)`. Never show stale error text underneath/alongside the new loading spinner.
- **No retry limit/backoff needed at this scope** — a human clicking retry repeatedly is an acceptable UX; no exponential backoff or max-attempts counter required. `[ASSUMPTION]`, note as a limitation if asked.
- **Implementation shape:**
  ```jsx
  function ErrorState({ message, onRetry }) {
    return (
      <div role="alert">
        <p>{message}</p>
        <button onClick={onRetry}>Retry</button>
      </div>
    );
  }
  // usage: <ErrorState message={error.message} onRetry={refetch} />
  ```
- `useSuppliers` hook's `refetch` must be the **same function reference** used for the initial load (not a separately-defined duplicate), so retry behavior is guaranteed identical to the original request — no drift between "how we load" and "how we retry."

### 6.7 Accessibility Requirements (apply throughout)

- Every form input has an associated `<label htmlFor>`.
- Validation messages linked via `aria-describedby`, and the input has `aria-invalid="true"` when errored.
- Status badges carry text, not color alone (color + text label, e.g., "● APPROVED").
- Buttons disabled via `disabled` attribute, not just visually greyed with no semantic disabling, when an action is invalid.

---

## 7. Cross-Cutting Concerns

| Concern | Backend | Frontend |
|---|---|---|
| Loading state | N/A (stateless) | `isLoading` flag while fetch in flight, skeleton/spinner shown |
| Empty state | Returns `[]` | `EmptyState` component: "No suppliers yet — create one" |
| Error state | Structured `{code,message}` + correct HTTP status | `ErrorState` component with retry action for GETs; inline/banner for mutations |
| Whitespace | Trimmed server-side (source of truth) | Trimmed client-side too (UX speed), but never trusted alone |
| VAT comparison | Case-insensitive + trimmed, DB unique index + service pre-check | Not re-validated client-side beyond "required" — server is authoritative |
| CORS | Backend allows frontend origin (env-configurable) | N/A |
| Env config | `.env`: `MONGO_URI`, `PORT`, `CORS_ORIGIN` | `.env`: `VITE_API_BASE_URL` |

---

## 8. Testing Strategy (24-Hour Scope — see Section 0.1)

### 8.1 Backend (Jest + Supertest, or Mocha/Chai — pick one, be consistent)

**Unit (`domain/` — no DB, no HTTP) — CORE, write all of these, they're fast and high-value:**
1. `nextStatus` returns correct next state for each valid transition.
2. `nextStatus` throws `INVALID_STATUS_TRANSITION` for every invalid transition (table-driven test covering all illegal pairs).
3. `assertNotSelfApproval` throws when `createdBy === actingUserId`, passes otherwise.
4. `assertRejectionReasonProvided` throws on empty string, whitespace-only string, and `undefined`.
5. `normalizeVatId` trims and uppercases consistently.

**Integration (`tests/integration/supplierApi.test.js`, in-memory Mongo via `mongodb-memory-server`) — CORE, exactly 3:**
1. `POST /api/suppliers` with duplicate VAT (case/whitespace variants) → `409 VAT_ID_ALREADY_EXISTS`.
2. Creator attempts `POST .../approve` on own supplier → `403 SELF_APPROVAL_NOT_ALLOWED`.
3. Full happy-path: create (Anna) → submit → approve (Max) → verify `approvedBy`/status.

*OPTIONAL, only if time remains:* reject-without-reason, approve/reject on an already-terminal supplier, missing `X-User-Id`.

### 8.2 Frontend (React Testing Library + Vitest/Jest) — CORE, exactly 2–3:

1. `SupplierForm`: submitting with empty required fields shows validation messages, does not call `createSupplier`.
2. `ApprovalActions`: given `activeUser === createdBy` and status `PENDING_APPROVAL`, approve/reject are not rendered; explanatory note shown instead.
3. *(if time allows)* `ApprovalActions`: given a different active user, both buttons render and are clickable.

*OPTIONAL:* duplicate-VAT-preserves-form-state test, empty/error state tests for the table.

---

## 9. Execution Phases for AI Agents

### Phase 1 — Backend Foundation (Small–Medium)
- Scaffold Express app, Mongo connection, `Supplier` model, error/AppError infrastructure, `currentUser` middleware, seed users.
- **Handoff:** DB connects, server boots, `GET /api/users` returns the two static users. No supplier logic yet.

### Phase 2 — Backend Domain & Service Layer (Large)
- Implement `supplierStateMachine.js`, `supplierRules.js`, `supplierService.js`, `supplierRepository.js`.
- Wire controllers + routes for all 6 endpoints per Section 4.
- Write all unit + integration tests from Section 8.1.
- **Handoff:** API is fully functional and independently testable via curl/Postman without any frontend. This is the authoritative contract — frontend agent builds against this, not the other way around.

### Phase 3 — Frontend Data Layer & Shell (Medium)
- Scaffold React app (Vite recommended), `UserContext`, `api/supplierApi.js`, `useSuppliers` hook, routing shell (`SupplierOverviewPage` route, `CreateSupplierPage` route, `SupplierDetailPage` route).
- **Handoff:** App boots, can fetch and display raw supplier list (even with minimal styling), user switcher works.

### Phase 4 — Frontend Screens, Forms & Validation (Medium–Large)
- Build `SupplierTable`, `SupplierStatusBadge`, `SupplierForm` + client validation, `ApprovalActions`, `LoadingState`/`ErrorState`/`EmptyState`.
- Implement Scenario 1–8 behaviors end-to-end against the live backend from Phase 2.
- **Handoff:** All spec scenarios (Section 9.x of source doc) pass manually.

### Phase 5 — Frontend Tests, Polish, Documentation (Small–Medium)
- Write the 5 RTL tests from Section 8.2.
- Accessibility pass (labels, aria-describedby, focus management on error).
- Write root `README.md`: setup (backend + frontend + Mongo), run instructions, test instructions, architecture summary, assumptions (explicitly list every `[ASSUMPTION]` from this blueprint), known limitations, "what I'd improve for production."
- **Handoff:** Repository is runnable end-to-end from a clean clone following only the README.

---

## 10. Explicit Assumptions Log (carry into README verbatim)

- No real authentication; active user simulated via `X-User-Id` header (backend) / Context (frontend), matching the two static seed users.
- Backend does not gate actions by `role` field — only by the four-eyes `createdBy !== actingUser.id` check. Role is UI-only guidance.
- VAT ID uniqueness comparison is case-insensitive and whitespace-trimmed; enforced via Mongo unique index + service-layer pre-check for clean error messaging.
- No Redux/state library; React Context + a single data-fetching hook is sufficient at this scope.
- In-memory Mongo (`mongodb-memory-server`) used for integration tests; real MongoDB (local or Atlas) used for the running app via `MONGO_URI`.

---

## 11. Out of Scope (do not implement)

Real auth/login, user/role administration, invoice upload, OCR, email notifications, payment processing, external ERP/bank integration, Kubernetes, full audit framework, complete design system.

> Note: basic cloud deployment (Section 13) is now IN scope — it's required for demo purposes — but a full CI/CD pipeline, multi-environment infra, and IaC are still out of scope.

---

## 12. Database — Local First, Atlas as Optional Upgrade

**Default for this build: local MongoDB (`mongodb://localhost:27017/supplier_management`).** No account creation, no network config, no waiting on cluster provisioning — the agent should assume this and move straight to Section 5. Atlas is documented below purely as a drop-in swap for later, activated only by changing `MONGO_URI` in `.env` — no code changes required either way, since `config/db.js` (Section 12.2) just reads whatever URI is given.

Only read the rest of this section if there's spare time after everything in Section 0.1's CORE row is done.

### 12.1 Cluster Setup Steps (document these in README, agent should perform equivalent via user-provided credentials or leave as a manual pre-req)

1. Create a free **M0 cluster** on MongoDB Atlas.
2. Create a database user (`supplier-app-user`) with a strong generated password — never the Atlas account owner's login.
3. Network Access: for demo purposes, allow access from anywhere (`0.0.0.0/0`) — acceptable at this scope since there's no sensitive data and no real auth; **note this explicitly as a demo-only relaxation in the README's "what I'd improve for production" section.**
4. Copy the SRV connection string, database name `supplier_management`.
5. Store it only in `.env` (backend), never committed. `.env.example` documents the shape without real credentials.

### 12.2 Connection Hardening (`config/db.js`)

```js
const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");

  mongoose.set("strictQuery", true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000, // fail fast instead of hanging on bad network/creds
  });

  mongoose.connection.on("error", (err) => console.error("MongoDB connection error:", err));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));

  console.log("MongoDB connected:", mongoose.connection.name);
}

module.exports = { connectDB };
```

- `server.js` calls `connectDB()` before `app.listen(...)`; if connection fails, log the error and `process.exit(1)` rather than serving a broken app.
- Index creation (`vatId` unique index) is declared on the schema (Section 3.1) — Mongoose builds it automatically on first connection; agent should verify with `db.suppliers.getIndexes()` during manual testing that the index actually exists (auto-index can be disabled in some prod configs — explicitly leave `autoIndex: true`, default, since this is not high-throughput production).

### 12.3 Seeding for Demo

Add `backend/src/utils/seedDemoData.js`, run via `npm run seed`, **not** run automatically on server start (avoid silently duplicating data on every restart):

- Inserts 3–4 sample suppliers spanning all four statuses, so the overview screen looks populated the moment someone opens the demo instead of showing an empty state first.
- Script checks `if (await Supplier.countDocuments() > 0) return` before inserting, to be safely re-runnable.

---

## 13. Deployment Guide (OPTIONAL — Demo Hosting)

**Skip this entire section unless Section 0.1's CORE list is fully done with meaningful time left over.** Local demo (`npm run dev` on both apps, walked through live) satisfies the requirement to "show them the project" — deployment is a nice-to-have, not a requirement. If skipped, note in the README: "Deployed hosting was out of scope for the 24-hour build; app runs locally per the setup instructions above."

Goal if pursued: a shareable live URL, deployed with minimal ceremony, zero cost, standing up in minutes.

| Piece | Platform | Free tier notes |
|---|---|---|
| Frontend (React/Vite build) | **Vercel** | Auto-deploys from GitHub on push; zero config for a Vite app |
| Backend (Express API) | **Render** (Web Service) | Free tier sleeps after inactivity — first request after idle takes ~30–50s to wake; mention this to viewers before a live demo, or hit the health endpoint a minute before demoing |
| Database | **MongoDB Atlas M0** | Already covered in Section 12 |

### 13.1 Backend on Render

1. Push `backend/` (or the monorepo, with Render's "Root Directory" set to `backend`) to GitHub.
2. Create a new **Web Service** on Render, connect the repo.
3. Build command: `npm install`. Start command: `npm start` (ensure `package.json` has `"start": "node src/server.js"`).
4. Environment variables set in Render dashboard (never in code): `MONGO_URI`, `PORT` (Render injects its own `PORT`; `server.js` must read `process.env.PORT` and fall back to a local default, never hardcode `3000` in production listen call), `CORS_ORIGIN` (set to the eventual Vercel frontend URL).
5. Add a lightweight health check route `GET /health` → `{ status: "ok" }`, used both by Render's health monitor and by you pre-warming the free-tier instance before a demo.

### 13.2 Frontend on Vercel

1. Push `frontend/` (or monorepo with Root Directory `frontend`) to GitHub, connect to Vercel.
2. Framework preset: Vite. Build command `npm run build`, output dir `dist`.
3. Environment variable: `VITE_API_BASE_URL` = the Render backend's public URL (e.g. `https://supplier-api.onrender.com/api`).
4. `api/supplierApi.js` must read the base URL from `import.meta.env.VITE_API_BASE_URL` — never a hardcoded `localhost` fallback baked into the production build (a `localhost` dev-only fallback in code, gated by `import.meta.env.DEV`, is fine).

### 13.3 CORS Configuration (backend)

```js
const cors = require("cors");
app.use(cors({
  origin: process.env.CORS_ORIGIN, // exact Vercel URL, not "*", so credentials/headers behave predictably
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "X-User-Id"],
}));
```

`[ASSUMPTION]` Single allowed origin via env var is sufficient for a demo; a comma-separated list parsed into an array is a trivial upgrade if multiple preview URLs are needed (e.g. Vercel preview deployments per branch) — implement this from the start rather than hardcoding one string, since Vercel generates a new preview URL per PR:

```js
const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map(s => s.trim());
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)) , allowedHeaders: ["Content-Type", "X-User-Id"] }));
```

### 13.4 Pre-Demo Checklist (put this in README as a literal checklist)

- [ ] Hit the Render `/health` endpoint 1–2 minutes before presenting, so the free instance is warm.
- [ ] Confirm `VITE_API_BASE_URL` on Vercel points to the current Render URL (Render free-tier URLs are stable, but re-check after any redeploy).
- [ ] Run `npm run seed` once against the Atlas cluster so the demo doesn't open on an empty table.
- [ ] Walk through: create (Anna) → attempt self-approve (blocked) → switch to Max → approve → create a duplicate VAT (blocked) → reject with empty reason (blocked) → reject with reason (succeeds). This sequence demonstrates every rule in under 2 minutes.

---

## 14. Coding Standards & Quality Gates

Apply uniformly across both apps; an agent should configure these in Phase 1, not retrofit later.

### 14.1 Linting & Formatting

- **ESLint** (`eslint:recommended` + `eslint-plugin-react` for frontend) + **Prettier** — run manually (`npm run lint`) before final commit, not enforced automatically.
- Keep `console.log`/`console.error` usage minimal and intentional (startup logging, central error handler) — no dedicated logger utility needed at this scope (see Section 16, also trimmed).
- **Husky/lint-staged: CUT** (Section 0.1) — do not set up pre-commit hooks, not worth the setup time in a 24-hour window.

### 14.2 Naming & File Conventions

- Files: camelCase for modules (`supplierService.js`), PascalCase for React components (`SupplierForm.jsx`).
- No default exports for backend modules (named exports only) — improves grep-ability and refactor safety; React components use default export per convention.
- One responsibility per file — a controller file never contains business logic; a component file never makes a raw `fetch` call.

### 14.3 Commit Discipline

Meaningful, incremental commits mapped to the phases in Section 9, not one giant commit. Suggested pattern:
```
feat(backend): scaffold express app, db connection, error middleware
feat(backend): implement supplier state machine + unit tests
feat(backend): implement supplier service, repository, controllers, routes
test(backend): add integration tests for approval workflow rules
feat(frontend): scaffold app shell, user context, api client
feat(frontend): supplier overview page with loading/empty/error states
feat(frontend): create supplier form with validation
feat(frontend): supplier detail page + approval actions gating
test(frontend): component tests for form validation and approval gating
docs: README with setup, architecture, assumptions, limitations
chore: deployment config for Render/Vercel + Atlas connection docs
```

### 14.4 Definition of Done (per phase, from Section 9)

| Phase | Done means |
|---|---|
| 1 | `npm start` boots backend, connects to local MongoDB, `GET /health` and `GET /api/users` return 200 |
| 2 | Every endpoint in Section 4 works via curl/Postman; all Section 8.1 tests pass; **manually attempt to bypass the frontend and break a rule via raw HTTP — it must fail correctly** |
| 3 | Frontend boots, lists real suppliers from the live API, user switcher changes `X-User-Id` sent on subsequent calls |
| 4 | All 8 full-stack scenarios (source spec Section 9) reproduced manually end-to-end without console errors |
| 5 | All frontend tests pass, Lighthouse/manual accessibility spot-check on the form and table, README complete, deployed URLs live and working from a fresh browser/incognito session |

---

## 15. Security & Robustness Checklist (proportionate to scope — not enterprise-grade)

- [ ] No secrets committed — `.env` in `.gitignore`, `.env.example` has placeholder values only.
- [ ] All Mongoose queries use the ORM's parameterization (no raw string-concatenated queries) — default behavior, just don't circumvent it with `$where` or raw JS eval.
- [ ] Request body size limited (`express.json({ limit: "10kb" })`) — trivial guard against abuse, appropriate even at demo scope.
- [ ] `helmet` middleware added for sensible default HTTP headers — low effort, meaningfully better default posture.
- [ ] Rate limiting explicitly **not** implemented — out of scope, note this as a known limitation for production readiness rather than silently omitting it.
- [ ] Input validation (Section 5.4) happens before any DB write — reject malformed payloads with `VALIDATION_ERROR` before touching Mongoose.
- [ ] `X-User-Id` is validated against the static known user list (Section 3.3) — an arbitrary/unknown ID must be rejected (`401 UNKNOWN_USER`), not silently accepted as a valid actor.

---

## 16. Observability (Trimmed for 24-Hour Scope)

- **Morgan/request-logging middleware: CUT** (Section 0.1) — not worth the setup time.
- Keep only: central error handler logs the full error server-side (`console.error` with stack) but returns only the safe `{code, message}` shape to the client — never leak stack traces or Mongo internals to the frontend. This one line of defensive logging is cheap and worth keeping regardless of time pressure.
- `GET /health` route is still worth the 3 lines of code — useful for quick manual sanity checks even without deployment, and free if deployment does happen later.

---

## 17. Final Deliverable Checklist (24-Hour Scope — what "done" actually looks like)

**Core (must have):**
- [ ] Monorepo pushed to GitHub with the structure from Section 2 and incremental commits (Section 14.3).
- [ ] Backend runs locally against local MongoDB (`npm run dev` in `backend/`), `/health` returns 200.
- [ ] Frontend runs locally (`npm run dev` in `frontend/`), loads suppliers from the live local API.
- [ ] `npm run seed` populates a few demo suppliers spanning all four statuses, so the demo doesn't open empty.
- [ ] Backend unit tests (Section 8.1, all 5) + 3 integration tests pass (`npm test` in `backend/`).
- [ ] 2–3 frontend component tests pass (`npm test` in `frontend/`).
- [ ] User switcher, rejection reason field, and retry button all behave exactly per Sections 6.3/6.4/6.6.
- [ ] All 8 full-stack scenarios from the source spec walk through correctly by hand.
- [ ] README covers: local setup (backend + frontend + local Mongo), running tests, architecture summary, full assumptions log (Section 10), known limitations, and what was intentionally cut for the 24-hour window (Atlas, deployment, husky, morgan — per Section 0.1) with a one-line note on how each would be added back given more time.

**Optional (only if core is done early):**
- [ ] MongoDB Atlas swap (Section 12) with connection verified.
- [ ] Render + Vercel deployment (Section 13) with a live URL.
- [ ] Remaining OPTIONAL tests from Section 8.
- [ ] Pre-demo checklist (Section 13.4), only relevant if deployment was actually done.
