# AGENTS.md — FP-pemweb-K11 Baseline

> **Source of Truth**: Derived from *Brief Final Project Pemrograman Web* (ET234305, Semester 3, Departemen Teknologi Informasi ITS).
> **Format**: Group of 4 students · Assigned end of Week 14 · Demo on `localhost` in Week 16.

## 1. Project Goal

Build an integrated **frontend + backend** web application that solves a single end-to-end business process. The chosen domain **must** involve an atomic action that mutates multiple records at once (e.g., approving a request while simultaneously deducting stock and writing an audit log).

- **Chosen Domain Direction**: **Campus Canteen Online Ordering (*Pemesanan Kantin Kampus Online*)**
- **Current Phase**: Tech stack foundation complete; business process draft and database schema are pending finalization by the team.

---

## 2. Finalized Tech Stack & Architecture

- **Repository Layout**: TypeScript monorepo (`backend/` + `frontend/` inside `FP-pemweb-K11`)
- **Backend (`backend/`)**:
  - **Node.js + Express 5 + TypeScript** (`src/app.ts` separated from `src/server.ts` for future serverless deployment)
  - **PostgreSQL** (Neon-ready via `DATABASE_URL` pooled + `DIRECT_URL` direct, with optional local Docker Compose fallback)
  - **Prisma `6.19.3`** (`prisma/schema.prisma` + `prisma/seed.ts`)
  - **Validation & Security**: `zod` for request validation, `bcryptjs` (`src/utils/password.ts`) for password hashing
  - **Testing**: `vitest` (`npm test`)
- **Frontend (`frontend/`)**:
  - **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4**
  - **API Client**: Native Fetch API via `src/lib/api.ts`, using React components, `props`, `useState`, and `useEffect`
  - **Note on Brief Compliance**: The brief's minimum spec names *React Router*; this project intentionally upgrades to **Next.js App Router** for full-stack integration and future Vercel deployment.
- **Language Convention**:
  - **UI labels, status names, and user-facing error messages**: Indonesian
  - **Code, file names, schema fields, and API identifiers**: English
- **Deferred Scope**: GitHub Actions CI/CD and Vercel deployment will be configured after the core tech stack and domain features stabilize.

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

## 4. Testing, Documentation & Submission Checklist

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

## 5. Grading Rubric (100 Points)

*(75 group points + 25 individual points)*

| Criteria | Points |
| --- | --- |
| Problem analysis & user needs | 25 |
| Solution modeling & design | 30 |
| Implementation & testing | 20 |
| Code understanding | 25 |
| **Total** | **100** |

---

## 6. Git Workflow & Atomic Commits

### Branching Strategy (GitHub Flow)
- Use a single long-lived `main` branch (no separate `dev` branch); keep `main` always runnable.
- Branch per task off `main`: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`.
- Merge via Pull Request after passing `npm run typecheck`, `npm test`, and `npm run build`, and pull `main` frequently to avoid migration/lockfile conflicts.

### Atomic Commits
- **One logical change per commit**: Each commit covers one self-contained unit of work (e.g., Prisma schema + migration, a single API module + tests, one UI view/component, or documentation); do not bundle unrelated changes together.
- **Always buildable & testable**: Every commit should leave the codebase compiling and tests passing so commits can be safely reviewed, bisected, or reverted independently.
- **Separate database schema commits**: Commit `backend/prisma/schema.prisma` and its generated migration independently from feature routes/UI changes.
- **Conventional Commit messages**: Use `type(scope): imperative summary`, e.g., `feat(backend): add order approval transaction`, `feat(frontend): add menu list page`, `chore(db): add canteen schema migration`, `docs: update AGENTS.md`.

---

## 7. Agent Working Guidelines

- **Keep requirements strict**: Do not skip backend validation, transactions, or pagination/filter/sort query support.
- **No silent failures**: Surface backend validation and transaction errors cleanly to the React UI.
- **Stay local-demo ready**: Everything must run cleanly on `localhost` with reproducible migrations and seed data.
- **Use atomic commits**: When asked to commit, split work into focused, single-purpose commits following the Conventional Commit rules above.
- **Update this file**: Once the team finalizes the exact canteen business process, Prisma schema, and status state machine, document them here so all contributors and agents stay aligned.
