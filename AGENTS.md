# AGENTS.md — FP-pemweb-K11 Baseline

> **Source of Truth**: Derived from *Brief Final Project Pemrograman Web* (ET234305, Semester 3, Departemen Teknologi Informasi ITS).
> **Format**: Group of 4 students · Assigned end of Week 14 · Demo on `localhost` in Week 16.

## 1. Project Goal

Build an integrated **frontend + backend** web application that solves a single end-to-end business process. The chosen domain **must** involve an atomic action that mutates multiple records at once (e.g., approving a request while simultaneously deducting stock and writing an audit log).

- **Chosen Domain**: **Kanpus ITS (*Kantin Pusat ITS*) — Campus Canteen Online Ordering**
- **Current Phase**: Tech stack foundation, business process, lean 9-table ERD, and 4-person team split finalized; ready for Prisma schema/seed and feature implementation.

---

## 2. Finalized Tech Stack & Architecture

- **Repository Layout**: TypeScript monorepo (`backend/` + `frontend/` inside `FP-pemweb-K11`)
- **Backend (`backend/`)**:
  - **Node.js + Express 5 + TypeScript** (`src/app.ts` separated from `src/server.ts` for future serverless deployment)
  - **PostgreSQL** (Neon-ready via `DATABASE_URL` pooled + `DIRECT_URL` direct, with optional local Docker Compose fallback)
  - **Prisma `6.19.3`** (`prisma/schema.prisma` + `prisma/seed.ts`)
  - **Validation & Security**: Manual TypeScript request validation (returning `AppError` 400 errors), `bcryptjs` (`src/utils/password.ts`) for password hashing
- **Frontend (`frontend/`)**:
  - **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4**
  - **API Client**: Native Fetch API via `src/lib/api.ts`, using React components, `props`, `useState`, and `useEffect`
  - **Note on Brief Compliance**: The brief's minimum spec names *React Router*; this project intentionally upgrades to **Next.js App Router** for full-stack integration and future Vercel deployment.
- **Language Convention**:
  - **UI labels, status names, and user-facing error messages**: Indonesian
  - **Code, file names, schema fields, and API identifiers**: English
- **CI/CD & Deployment**: GitHub Actions **CI** (`.github/workflows/ci.yml`) runs on `main` pushes and PRs (Prisma validate/generate, typecheck, build, frontend lint); **CD / Vercel deployment** remains deferred until full-stack integration stabilizes.

---

## 3. Minimum Functional & Technical Requirements

> **Important**: All items in this section (*Ketentuan Minimum*) represent the **minimum floor**, not a cap. Additional features (authentication, role-based access, tests, richer UX, etc.) are encouraged as long as every minimum requirement below is satisfied.

### 3.1 Business Process
- Document the target users, the core problem, and the expected outcome.
- Design a workflow with **at least 4 statuses** and **at least 1 decision branch** (e.g., `Diajukan` → `Disetujui` → `Dikembalikan`, with branch `Diajukan` → `Ditolak`).
- Explicitly define which actions are permitted in each status.

### 3.2 Relational Database (PostgreSQL + Prisma)
- Define **at least 4 tables** actively used by the application (plus any audit/log table needed for transactional logging).
- Model a **parent–detail** relationship (e.g., `Order` ↔ `OrderItem`).
- Model **at least one many-to-many** relationship using an explicit junction table.
- Include:
  - Entity Relationship Diagram (**ERD**)
  - Prisma **migrations**
  - Database **seed** data (`prisma/seed.ts`)

### 3.3 Business Rules & Database Transactions (Backend)
Enforce all three business rules on the backend:
1. **Restricted status transitions**: Validate state machine transitions; reject invalid jumps.
2. **Stored-data constraint checks**: Verify limits against current database state (e.g., menu/stock availability) before committing.
3. **Prevent duplicate or conflicting actions**: Guard against repeated submissions or concurrent/conflicting state changes (idempotency / status checks).

Transactionality:
- Use a **Prisma database transaction** (`prisma.$transaction`) on at least one action that modifies multiple records **including writing a log record**.
- If any check or step fails, **roll back all changes** from that action atomically.

### 3.4 Express API
- Provide **CRUD** endpoints for the business process and supporting entities.
- The **primary list endpoint** must support:
  - **Search** (`search`)
  - **Filtering**
  - **Sorting** (`sortBy`, `sortOrder`)
  - **Pagination** (`page`, `limit` — use `backend/src/utils/pagination.ts`)
- All form **dropdown options** must be fetched from backend API endpoints (do not hardcode dynamic entity lists in the frontend).
- Use the standard JSON error envelope via `AppError` and `backend/src/middleware/errorHandler.ts`:
  ```json
  { "error": { "code": "ERROR_CODE", "message": "Pesan bahasa Indonesia", "details": {} } }
  ```

### 3.5 Security & Password Handling
- Always hash and verify account passwords using `hashPassword` and `verifyPassword` in `backend/src/utils/password.ts` (`bcryptjs` with per-password salt, cost factor >= 12).
- Never store or log plaintext passwords.
- Never return `passwordHash` (or equivalent secret columns) in API responses.

### 3.6 Frontend Views & States
- Implement pages using **Next.js App Router** and **Tailwind CSS**:
  - **List page** (connected to search, filter, sort, and pagination)
  - **Detail page** (using URL parameters, e.g., `/orders/[id]`)
  - **Form page(s)** (create/edit, loading dropdowns from backend)
  - **Dashboard page**
- Required UI states on data-driven views (reusable components in `frontend/src/components/ui/StateViews.tsx`):
  - **Loading** state (`LoadingState`)
  - **Empty** state (`EmptyState`)
  - **API error & validation** messages (`ErrorBanner`)

### 3.7 Monitoring Dashboard
- Display summary metrics grouped by **category** or **status**.
- **Auto-refresh** automatically to reflect the latest database state.
- Aggregates must reflect **all** matching records across the dataset (not just the current paginated page).

---

## 4. Finalized Domain Design — Kanpus ITS

### 4.1 Actors & Roles
1. **`CUSTOMER` (Pelanggan)** — Students, lecturers, and ITS staff browsing open stalls/menus, managing a client-side cart, checking out, simulating payment, tracking orders, and submitting 1 rating on completed orders.
2. **`TENANT` (Admin Tenant)** — Stall owner (`Tenant.ownerId`) toggling `isOpen`, managing own `MenuItem`s (`stock`, `isAvailable`, `MenuItemTag`), confirming single-tenant `CASH` payments, accepting/rejecting/advancing own orders, and viewing the Tenant Dashboard.
3. **`ADMIN` (Admin Kantin)** — Central canteen manager toggling `Tenant.isActive`, managing users, monitoring all orders across stalls, and viewing the Admin Dashboard & Reports.

### 4.2 Key Architectural Decisions
- **Multi-tenant cart → atomic split**: Client-side cart (`localStorage` + React state) allows ordering across multiple tenants. At Checkout, the backend validates live prices, stock, and stall status, then splits the cart into **1 `Order` per `Tenant`** linked by a shared `checkoutGroupId` UUID.
- **Stall availability gate**: Both `Tenant.isActive` (Admin) **and** `Tenant.isOpen` (Tenant) must be `true` to order. When false (or `MenuItem.isAvailable === false` / `stock <= 0`), the UI renders cards greyed out/disabled.
- **Mock payment & per-order refund**:
  - **100% simulated `QRIS`** (no real payment gateway): creates order(s) with `paymentStatus = UNPAID`, `paymentExpiresAt = now + 15 min`, a mock QRIS card, and a `"Simulasi Bayar QRIS"` button with an idempotency guard. Batch QRIS pay updates all `WAITING_FOR_PAYMENT` orders sharing `checkoutGroupId` inside a single transaction.
  - **`CASH`** is restricted to single-tenant `SELF_PICKUP` orders and confirmed by the Tenant.
  - Payment and refund fields (`checkoutGroupId`, `paymentMethod`, `paymentStatus`, `paymentExpiresAt`, `paidAt`) live directly on `Order` (no separate `Payment` table).
- **Lean rating, delivery & image fields**: `rating` (`1..5`) and `reviewComment` live directly on `Order` (editable once when `COMPLETED`, no separate `Review` table); `deliveryLocation` is a text field on `Order` (required when `fulfillmentMethod === DELIVERY`); external `imageUrl` strings are used on `Tenant` and `MenuItem` (no file-upload server).
- **Authentication**: JWT Bearer tokens (`register`, `login`, `me` using `bcryptjs` in `backend/src/utils/password.ts`) with role and tenant-ownership middleware, plus seeded demo accounts for all 3 roles.

### 4.3 Order Status State Machine (7 Statuses, 3 Branches)
- `WAITING_FOR_PAYMENT` → `PENDING` *(mock QRIS pay or Tenant Cash confirm)* **OR** `CANCELLED` *(Customer cancels or `paymentExpiresAt` passed)*
- `PENDING` → `PREPARING` *(Tenant accepts via atomic `prisma.$transaction`: verifies `stock >= quantity`, deducts `MenuItem.stock` for every `OrderItem`, updates status, writes `OrderLog`; rolls back all changes on shortage → `422 INSUFFICIENT_STOCK`)* **OR** `CANCELLED` *(Tenant rejects due to stock shortage → `paymentStatus = REFUNDED` + `OrderLog`)*
- `PREPARING` → `READY_FOR_PICKUP` *(`SELF_PICKUP` only)* **OR** `ON_DELIVERY` *(`DELIVERY` only)*
- `READY_FOR_PICKUP` / `ON_DELIVERY` → `COMPLETED` *(Customer may submit 1 rating)*

### 4.4 Enforced Backend Business Rules
1. **Restricted status transitions**: Reject invalid state jumps and wrong fulfillment branches (`409 INVALID_STATUS_TRANSITION`).
2. **Stored-data constraint checks**: Verify stall `isActive && isOpen`, menu `isAvailable`, and numeric `stock >= quantity` at checkout and atomically inside the Tenant Accept transaction with full rollback (`422 INSUFFICIENT_STOCK`).
3. **Duplicate/conflicting action prevention**: Idempotent payment confirmation, guarded accept/reject/cancel transitions, and 1 rating per `COMPLETED` order (`409`).

### 4.5 Lean 9-Table Database Schema
- **Core (6)**: `User`, `Tenant`, `MenuItem` (numeric `stock: Int` + `isAvailable: Boolean`), `Order` (parent), `OrderItem` (detail with `menuItemName` and `unitPrice` snapshots), `OrderLog` (audit log written inside `prisma.$transaction`)
- **Categorization & M:N (3)**: `Category` (1:N primary category on `MenuItem` for non-double-counted dashboard totals and backend dropdowns), `Tag`, `MenuItemTag` (explicit M:N junction table)
- **Enums (5)**: `Role` (`CUSTOMER`, `TENANT`, `ADMIN`), `OrderStatus` (`WAITING_FOR_PAYMENT`, `PENDING`, `PREPARING`, `READY_FOR_PICKUP`, `ON_DELIVERY`, `COMPLETED`, `CANCELLED`), `FulfillmentMethod` (`SELF_PICKUP`, `DELIVERY`), `PaymentMethod` (`QRIS`, `CASH`), `PaymentStatus` (`UNPAID`, `PAID`, `REFUNDED`)

### 4.6 Rebalanced 4-Person Team Split & File Ownership

| Member | Role | Owned Deliverables & Boundaries | Primary Files / Folders |
| --- | --- | --- | --- |
| **Person 1** | **Backend Core + Full-Stack Integration** *(zero UI design/styling)* | Prisma schema/migrations/seed, Auth API (`register`, `login`, `me`, `bcryptjs`, JWT + role/tenant middleware), Order workflow & atomic transaction API (`checkout`, mock `QRIS`/`CASH` pay, Tenant Accept `prisma.$transaction` stock deduction & rollback, reject/refund, transitions, rating), shared FE contract + wiring live API/JWT/cart into Frontend 1 & 2's completed pages (including Navbar auth/cart state), later CI/CD & Vercel | `backend/prisma/*`, `backend/src/middleware/auth.ts`, `backend/src/modules/{auth,orders}/*`, `backend/src/utils/password.ts`, `frontend/src/types/api.ts`, `frontend/src/lib/api.ts`, `frontend/src/context/*` |
| **Person 2** | **Backend Engineer (Catalog, Users & Dashboards)** | `categories` & `tags` lookup/dropdown APIs, `tenants` & `menus` CRUD (search/filter/sort/pagination, `stock`, `isAvailable`, `MenuItemTag`), Admin `users` management API, `/api/dashboard/admin` & `/api/dashboard/tenant` full-dataset aggregates | `backend/src/modules/{categories,tags,tenants,menus,users,dashboard}/*` |
| **Person 3** | **Frontend Engineer (Customer UI)** | Shared `Navbar`, `/login` & `/register`, `/menu` & `/menu/[id]`, `/tenants` & `/tenants/[id]`, `/cart` (qty/notes, fulfillment, mock `QRIS`/`Tunai`), `/orders` & `/orders/[id]` (mock QRIS pay, status tracker, cancel, 1–5 rating) | `frontend/src/components/layout/Navbar.tsx`, `frontend/src/app/{login,register,menu,tenants,cart,orders}/**`, `frontend/src/components/customer/**` |
| **Person 4** | **Frontend Engineer (Tenant & Admin UI)** | Tenant Panel (`/tenant/*`: Orders queue, My Menu with `stock` + `isAvailable`, Stall Settings `Open`/`Closed`, auto-refreshing Tenant Dashboard) & Admin Panel (`/admin/*`: auto-refreshing Dashboard & Reports, Order Management, Tenant `Active`/`Inactive`, User Management) | `frontend/src/app/{tenant,admin}/**`, `frontend/src/components/dashboard/**` |

- **Frontend Handoff Rule**: Frontend 1 & 2 build UI against the shared TypeScript interfaces in `frontend/src/types/api.ts`, isolate dummy data in a separate `mocks/` folder, and render `LoadingState`, `EmptyState`, and `ErrorBanner` from `frontend/src/components/ui/StateViews.tsx` so Person 1 can drop in live API calls cleanly.

---

## 5. Testing, Documentation & Submission Checklist

### Repository & `README.md`
- [ ] Repository link(s) for frontend, backend, and any additional services
- [ ] `README.md` containing:
  - [ ] Brief problem & user analysis
  - [ ] ERD
  - [ ] Setup & run instructions (including DB migrate & seed)
  - [ ] Contribution breakdown for each of the 4 members
  - [ ] Application screenshots

### Required Test Scenarios (with Evidence)
1. **Happy Path**: Complete the primary end-to-end flow through the UI and verify data persistence.
2. **Positive & Negative Cases**: Test valid transitions/actions as well as rejected cases (e.g., insufficient stock rollback, duplicate/conflicting action rejection).
3. **Dashboard Accuracy**: Verify dashboard summaries match the full dataset under active filters, including records on other pagination pages.

---

## 6. Grading Rubric (100 Points)

*(75 group points + 25 individual points)*

| Criteria | Points |
| --- | --- |
| Problem analysis & user needs | 25 |
| Solution modeling & design | 30 |
| Implementation & testing | 20 |
| Code understanding | 25 |
| **Total** | **100** |

---

## 7. Git Workflow & Atomic Commits

### Branching Strategy (GitHub Flow)
- Use a single long-lived `main` branch (no separate `dev` branch); keep `main` always runnable.
- Branch per task off `main`: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`.
- Merge via Pull Request after passing `npm run typecheck` and `npm run build`, and pull `main` frequently to avoid migration/lockfile conflicts.

### Atomic Commits
- **One logical change per commit**: Each commit covers one self-contained unit of work (e.g., Prisma schema + migration, a single API module + tests, one UI view/component, or documentation); do not bundle unrelated changes together.
- **Always buildable & testable**: Every commit should leave the codebase compiling and tests passing so commits can be safely reviewed, bisected, or reverted independently.
- **Separate database schema commits**: Commit `backend/prisma/schema.prisma` and its generated migration independently from feature routes/UI changes.
- **Conventional Commit messages**: Use `type(scope): imperative summary`, e.g., `feat(backend): add order approval transaction`, `feat(frontend): add menu list page`, `chore(db): add canteen schema migration`, `docs: update AGENTS.md`.

---

## 8. Agent Working Guidelines

- **Keep requirements strict**: Do not skip backend validation, transactions, or pagination/filter/sort query support.
- **No silent failures**: Surface backend validation and transaction errors cleanly to the React UI.
- **Stay local-demo ready**: Everything must run cleanly on `localhost` with reproducible migrations and seed data.
- **Use atomic commits**: When asked to commit, split work into focused, single-purpose commits following the Conventional Commit rules above.
- **Update this file**: Once the team finalizes the exact canteen business process, Prisma schema, and status state machine, document them here so all contributors and agents stay aligned.
