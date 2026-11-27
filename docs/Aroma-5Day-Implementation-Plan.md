# 🌿 Aroma — 5-Day Implementation Plan

> [!IMPORTANT]
> **Starting point:** Repo is blank (only `/docs`). Everything is greenfield.
> **Architecture:** Decoupled — Next.js (frontend, Vercel) + Express (backend, Railway) + Supabase (PostgreSQL + Storage).
> **Priority rule:** If time compresses, protect P0 invariants first — tenant isolation, RBAC, referral credit ≠ follow-up, import exact counts, subscription idempotency.

## 🗓️ Schedule

| Day | Date | Phase |
|-----|------|-------|
| Day 1 | Tue Nov 24 | Foundation — monorepo, DB, auth, shell |
| Day 2 | Wed Nov 25 | Catalogue, RBAC, public storefront |
| Day 3 | Thu Nov 26 | Import pipeline + Sales/Referral system + **Deploy** |
| Day 4 | Fri Nov 27 | Theme, Media (Supabase Storage), Subscription simulator |
| Day 5 | Sat Nov 28 | 4,500 seed, tests, polish, README, recording |

## 🔧 Confirmed Stack

| Layer | Technology | Host |
|-------|-----------|------|
| Frontend | Next.js App Router + TypeScript + Tailwind + shadcn/ui | Vercel |
| Backend | Node.js + Express + TypeScript | Railway |
| Database | PostgreSQL via Supabase (Prisma ORM) | Supabase |
| Media storage | Local disk adapter (Day 1–2) → Supabase Storage S3 (Day 3+) | Supabase |
| Shared package | `@aroma/shared` — Zod schemas, DTOs, permissions, SKU utils | npm workspace |
| Auth | JWT access tokens + HttpOnly refresh cookies | — |
| CSV/XLSX | csv-parse + ExcelJS | — |
| Testing | Vitest + Supertest + Playwright | — |

> [!NOTE]
> **Supabase setup (you do before Day 1):** Create a Supabase project → copy `DATABASE_URL` (port 6543, `?pgbouncer=true`) and `DIRECT_URL` (port 5432) + create a Storage bucket named `aroma-media`.
> **Local disk adapter:** Days 1–2 use a `StorageAdapter` interface backed by local disk. Day 3 deploy swaps it to Supabase Storage — zero business logic changes.

---

## High-Level Architecture Recap

```
aroma/
├── frontend/      → Next.js App Router + Tailwind + shadcn/ui
├── backend/       → Express + TypeScript + Prisma
└── packages/
    └── shared/   → Zod schemas, DTOs, permission constants, SKU utils
```

**Core constraint:** Backend is a standalone REST API — frontend **never** touches Prisma or Postgres directly.

---

## Day 1 — Foundation: Monorepo, DB Schema, Auth, Shell UI

**Goal by EOD:** You can log in as any of the 5 role types and see role-specific shells. Migrations run clean. Seed produces all demo accounts.

### 1A — Monorepo & Tooling Setup
- [ ] Init npm workspaces: `frontend/`, `backend/`, `packages/shared/`
- [ ] Configure root `tsconfig.json` + per-package configs
- [ ] Set up `eslint`, `prettier` at root
- [ ] Add `.env.example` with all required vars (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `APP_URL`, `SUPABASE_*`, `DEMO_MODE`)

### 1B — Shared Package (`@aroma/shared`)
- [ ] Zod schemas: auth (login, signup), basic product shape, SKU normalization utility
- [ ] TypeScript DTOs for API response contracts
- [ ] Permission constants: `CATALOG_READ`, `CATALOG_WRITE`, `CATEGORY_WRITE`, `MEDIA_WRITE`, `FEEDBACK_READ`, `BILLING_READ`, `BILLING_WRITE`
- [ ] Role enum: `MAIN_ADMIN`, `SALES_ADMIN`, `SALES_REP`, `CLIENT_ADMIN`, `CLIENT_STAFF`

### 1C — Backend: Prisma Schema & Migrations
Full schema (all entities):
- [ ] `User`, `Merchant`, `Store`, `StaffMembership`, `StaffInvite`
- [ ] `SalesRep`, `Lead`, `Referral`, `FollowUpAssignment`
- [ ] `Category`, `Subcategory`, `Product`, `ProductMedia`
- [ ] `Theme`, `Feedback`
- [ ] `Plan`, `Subscription`, `Payment`, `PaymentEvent`
- [ ] `ImportJob`, `ImportRowResult`
- [ ] `AuditLog`
- [ ] Key indexes: `(merchantId, skuNormalized)`, `(merchantId, status, updatedAt)`, `(storeId, status, categoryId)`
- [ ] Run `prisma migrate dev` from clean DB

### 1D — Backend: Auth Module
- [ ] `POST /api/auth/signup` — creates User + Merchant + Store transactionally; captures `?ref=` token
- [ ] `POST /api/auth/login` — argon2 verify → JWT access token + HttpOnly refresh cookie
- [ ] `POST /api/auth/logout` — revoke refresh token
- [ ] `POST /api/auth/refresh` — rotate tokens
- [ ] `authenticate.ts` middleware — verify JWT, check user active status
- [ ] `authorize.ts` middleware — role + membership + permission check (default deny)
- [ ] `validate.ts` middleware — Zod-based body/query/params validation
- [ ] `errorHandler.ts` — typed error responses (400/401/403/404/409/413/429)

### 1E — Backend: Seed Script
- [ ] Demo users: `admin@aroma.com`, `sales@aroma.com`, `repa@aroma.com`, `repb@aroma.com`, `merchant.a@aroma.com`, `staff@aroma.com`, `merchant.b@aroma.com`
- [ ] 2 Merchants: "Demo Furniture" (Pro plan) + "Demo Living" (Starter plan)
- [ ] Sales Reps with unique referral tokens
- [ ] Plans: Starter + Pro with entitlements JSON

### 1F — Frontend: App Shell
- [ ] Next.js App Router setup with Tailwind + shadcn/ui primitives
- [ ] Design token CSS vars wired: `--canvas #121212`, `--panel #1A1A1A`, `--border #252525`, `--text #E7E7E7`, etc.
- [ ] Newsreader + Inter fonts loaded
- [ ] Auth pages: `/login`, `/signup` (with `?ref=` capture)
- [ ] `auth-context.tsx` — session state, permission helpers
- [ ] `api-client.ts` — typed fetch wrapper with auto JWT refresh
- [ ] Role-aware workspace shells:
  - `/platform` shell → Main Admin
  - `/sales` shell → Sales Admin / Rep
  - `/app` shell → Merchant workspace
- [ ] Collapsible sidebar with permission-filtered nav items
- [ ] Store switcher in top bar

**Day 1 Done When:** `npm run seed` runs clean; all 7 demo users can log in; each lands in their correct workspace shell.

---

## Day 2 — RBAC, Merchant Catalogue, Public Storefront

**Goal by EOD:** A merchant can create categories/products and a customer can browse the public store. Tenant isolation is enforced.

### 2A — Backend: RBAC & Tenant Isolation Layer
- [ ] `authorizationService` — `authorize(user, action, merchantId, resource)` — 5-step check
- [ ] Every merchant repository method accepts `merchantId` from server context — never from client
- [ ] `merchantService` — merchant CRUD, status management
- [ ] `staffService` — invite creation/acceptance, membership management, permission updates
- [ ] Staff invite: token hash only, one-time use, expiry enforced

### 2B — Backend: Catalogue Module
- [ ] `GET/POST /api/catalog/categories` + `PATCH/DELETE /api/catalog/categories/:id`
- [ ] Nested subcategory endpoints
- [ ] `GET/POST /api/catalog/products` with server-side pagination, search (name + SKU), filters (category, stock, status)
- [ ] `GET/PATCH/DELETE /api/catalog/products/:id`
- [ ] `POST /api/catalog/products/:id/publish`
- [ ] SKU normalization on every write (trim + lowercase) — unique index enforced at DB
- [ ] Category/Subcategory/Product all scoped to `merchantId`
- [ ] Soft-delete for products (status: ARCHIVED)

### 2C — Backend: Public Storefront Module
- [ ] `GET /api/public/stores/:slug` — store info + published theme
- [ ] `GET /api/public/stores/:slug/categories`
- [ ] `GET /api/public/stores/:slug/products` — paginated, PUBLISHED only, name+SKU search
- [ ] `GET /api/public/stores/:slug/products/:productSlug`
- [ ] Never expose: staff, payments, private drafts, merchant IDs, internal tokens
- [ ] `POST /api/public/stores/:slug/feedback`

### 2D — Frontend: Merchant Catalogue UI
- [ ] `/app/catalog` — paginated product table (search field, category filter, stock/status filter)
- [ ] `/app/categories` — category/subcategory manager (list, inline rename, reorder, delete confirm)
- [ ] `/app/catalog/new` and `/app/catalog/[id]` — product create/edit form (2-column desktop layout)
- [ ] `/app/staff` — invite staff, manage permissions
- [ ] Loading skeletons, empty states, validation errors, success toasts throughout

### 2E — Frontend: Public Storefront UI
- [ ] `/s/[storeSlug]` — store landing with published theme applied
- [ ] `/s/[storeSlug]/c/[categorySlug]` — category page, product grid/list toggle, pagination
- [ ] `/s/[storeSlug]/p/[productSlug]` — product detail (media gallery, SKU, price, stock label)
- [ ] Mobile-first, no login required
- [ ] Stock = 0 → "Out of stock" label
- [ ] SSR for SEO on public pages; `no-store` cache policy so edits reflect immediately

**Day 2 Done When:** Cross-tenant isolation test passes (Merchant A cannot see Merchant B's products via direct API calls). Public storefront shows only published products.

---

## Day 3 — Import Pipeline, Sales/Referral System

**Goal by EOD:** CSV/XLSX exact import counts work. Rep A → Rep B referral flow with attribution integrity is functional.

### 3A — Backend: Import Module
Deterministic 9-step pipeline:
1. Upload + file type/MIME check (CSV or XLSX only)
2. Parse headers (expect: `sku, name, category, subcategory, price, stock`)
3. Normalize all values
4. Validate each row (required fields, price ≥ 0, stock integer ≥ 0)
5. Detect duplicate normalized SKUs **within the file**
6. Classify each row: CREATE / UPDATE / UNCHANGED
7. Transactional upsert in batches of 100–250 rows
8. Persist `ImportRowResult` per row
9. Generate downloadable CSV rejection report (row number + reason)

- [ ] `POST /api/imports` — upload + kick off job (status: QUEUED → PROCESSING → COMPLETED/FAILED)
- [ ] `GET /api/imports/:id` — job status + summary totals
- [ ] `GET /api/imports/:id/results` — paginated row results
- [ ] `GET /api/imports/:id/rejection-csv` — download rejection file
- [ ] Upsert key: `merchantId + skuNormalized` (unique DB constraint is final guard)
- [ ] `csv-parse` for CSV, `ExcelJS` for XLSX
- [ ] Generate demo files:
  - `1050-row.csv` → 1,044 valid unique + 2 in-file duplicates + 4 invalid = **1,044 created, 6 rejected**
  - `2-row.xlsx` → 1 existing SKU update + 1 new create

### 3B — Backend: Sales & Referral Module
- [ ] `SalesRep` with unique `referralToken` and `salesId`
- [ ] Referral capture on signup: validate token server-side → create `Referral` record (immutable after creation)
- [ ] `creditedRepId` vs `followUpOwnerId` are **separate fields** on Merchant
- [ ] `POST /api/sales-reps` (Main Admin only)
- [ ] `GET /api/sales/dashboard` — Sales Admin: funnel counts, team, follow-up queue
- [ ] `GET /api/sales/referrals` — Rep's own credited merchants
- [ ] `GET/POST /api/sales/leads` — lead pipeline management
- [ ] `PATCH /api/sales/leads/:id/assignment` — reassign follow-up (does NOT touch `creditedRepId`)
- [ ] `POST /api/platform/referrals/:id/correction` — Main Admin attribution correction (audit log entry required: actor, old rep, new rep, reason, timestamp)

### 3C — Frontend: Import UI
- [ ] `/app/imports` — CSV/XLSX upload dropzone, progress bar, job history table
- [ ] Import summary counters: Created / Updated / Unchanged / Rejected
- [ ] "Download rejection report" button
- [ ] Row-level error display with row number and reason
- [ ] Re-import UI shows 0/0/1044/6 clearly

### 3D — Frontend: Sales Dashboards
- [ ] `/sales/referrals` — Rep's referral link (copy button), credited merchants, signup/paid status
- [ ] `/sales/leads` — lead list, follow-up queue, assignment controls
- [ ] `/sales/team` — Sales Admin team view, per-rep metrics (signups + paid conversions)
- [ ] `/platform/merchants` — Main Admin: merchant table, status/plan controls
- [ ] `/platform/audit` — Audit log viewer (actor, action, entity, before/after, timestamp)
- [ ] Attribution correction modal (reason field, old/new rep, confirmation)

**Day 3 Done When:** CSV import produces exactly 1,044/6; re-import produces 0/0/1,044/6; XLSX produces 1/1; Rep A stays credited after follow-up reassign to Rep B; failed first payment does NOT set paid conversion.

---

## Day 4 — Theme Editor, Media, Feedback, Subscription Machine

**Goal by EOD:** Theme draft/publish works; media uploads work; payment simulator triggers real backend state changes.

### 4A — Backend: Theme Module
- [ ] `GET /api/theme/draft` — load current draft JSON
- [ ] `PUT /api/theme/draft` — save draft (does NOT publish)
- [ ] `POST /api/theme/publish` — promote draft → `publishedJson`, bump `version`, record `publishedAt`
- [ ] `Theme` entity: `draftJson`, `publishedJson`, `publishedAt`, `version` (separate from draft)
- [ ] Public storefront reads `publishedJson` only
- [ ] After publish: invalidate/revalidate storefront route

### 4B — Backend: Media Module
- [ ] `POST /api/media/upload` — Multer → MIME + size validation → Supabase Storage → persist metadata row
- [ ] `PATCH /api/media/:id/order` — reorder product media
- [ ] `DELETE /api/media/:id` — delete from storage + DB
- [ ] Store only: `storageKey`, `mimeType`, `size`, `altText`, `sortOrder`, `type` (image/video/model)
- [ ] Never store file bytes in PostgreSQL

### 4C — Backend: Subscription State Machine + Simulator
Subscription states: `TRIAL` → `ACTIVE` → `PAST_DUE` → `CANCEL_SCHEDULED` → `CANCELED` / `SUSPENDED`

- [ ] `PaymentEvent` table with **unique `eventId`** (idempotency guard)
- [ ] `POST /api/demo/payment-events` — validate shape → store PaymentEvent → claim processing → execute state transition in transaction → mark processed
- [ ] Event types handled:
  - `FIRST_PAYMENT_SUCCEEDED` → ACTIVE, set `paidConversion = true`, record period
  - `FIRST_PAYMENT_FAILED` → stay TRIAL/PENDING, paidConversion stays false
  - `RENEWAL_SUCCEEDED` → advance `currentPeriodEnd` (once only — idempotency by eventId)
  - `RENEWAL_FAILED` → set PAST_DUE
  - `RETRY_SUCCEEDED` → back to ACTIVE, update period
  - `CANCEL_REQUESTED` → set `cancelAtPeriodEnd`, record `effectiveChangeAt`
  - `PLAN_CHANGE_SCHEDULED` → record new plan + effective date
- [ ] Duplicate eventId → return original result, no second state change
- [ ] Server-side entitlement resolver: given (merchant, plan, subscription status) → returns capabilities set (`BANNER_UPLOAD`, `AR_VIEWER`, `CUSTOM_THEME`, `PRODUCT_VIDEO`)
- [ ] Entitlements enforced at API level — not just UI

### 4D — Backend: Feedback Module
- [ ] `POST /api/public/stores/:slug/feedback` — public submission, rate-limited, name/phone optional per merchant settings
- [ ] `GET /api/feedback` — merchant-private inbox
- [ ] `PATCH /api/feedback/settings` — toggle name/phone fields

### 4E — Frontend: Theme Editor
- [ ] `/app/theme` — 2-column desktop layout (controls left, live storefront preview right)
- [ ] Controls: color palette pickers, font pair selector, grid/list toggle, density toggle
- [ ] "Preview" applies draft in editor only (no publish side effect)
- [ ] "Publish" → confirmation dialog → POST → shows version + publishedAt
- [ ] After publish: public store page shows new theme on refresh

### 4F — Frontend: Media Management
- [ ] `/app/media` — thumbnail list with drag-to-reorder, alt text editing, delete with confirmation
- [ ] Upload dropzone with progress, MIME/size validation feedback, retry on failure
- [ ] `@google/model-viewer` component for 3D GLB preview with AR launch
- [ ] AR fallback: rotate/zoom 3D in browser if AR not supported; static gallery if no model

### 4G — Frontend: Subscription UI
- [ ] `/app/billing` — current plan, subscription status badge, period dates, payment history
- [ ] `/demo/payments` — simulator UI: select merchant + event scenario, preview payload, process button, show result (event status, payment record, subscription state, entitlement changes)
- [ ] Preset demo actions: first success/failure, renewal, duplicate renewal, cancel, downgrade
- [ ] Clear "DEMO / SIMULATED" banner — no implied real money

### 4H — Frontend: Feedback UI
- [ ] Public feedback form on storefront (name/phone fields shown/hidden per merchant setting)
- [ ] `/app/feedback` — merchant dashboard: feedback list with date, product, optional contact

**Day 4 Done When:** Theme draft/publish roundtrip works and survives page refresh. Subscription simulator produces the correct state for all 7 event types. Duplicate renewal eventId does NOT extend period twice. Starter plan blocks AR/banner in both API and UI.

---

## Day 5 — 4,500 Seed, Testing, Polish, README & Submission Artifacts

**Goal by EOD:** All acceptance criteria pass. Repo is submittable. Demo recording done.

### 5A — Scale: 4,500 Product Seed
- [ ] `scripts/generate-products.ts` — deterministic generator: 4,500 items across categories/subcategories for one merchant, with sample media associations
- [ ] Add to seed pipeline: `npx ts-node scripts/generate-products.ts`
- [ ] Run with 4 photos + 1 video reference per product as scaling target (metadata only for demo)
- [ ] Verify: `SELECT COUNT(*) FROM "Product" WHERE "merchantId" = ...` = 4,500

### 5B — Performance Verification
- [ ] Run paginated search query on 4,500 items
- [ ] Record actual p50/p95 (target: API < 500ms for paginated search)
- [ ] Document hardware/DB/query/network conditions in README

### 5C — Automated Tests
Unit tests (Vitest):
- [ ] SKU normalization edge cases
- [ ] Entitlement resolver (all subscription states × plan combos)
- [ ] Payment event state transitions
- [ ] Duplicate event guard

Integration tests (Supertest):
- [ ] Cross-tenant isolation: Merchant A cannot read Merchant B products/categories/feedback/imports
- [ ] Staff billing deny + catalogue edit allow
- [ ] Import upsert correctness (exactly 1,044/6)

E2E tests (Playwright):
- [ ] Sales: Rep A link → signup → Rep B follow-up → credit stays A → first payment fail → paidConversion=false
- [ ] Attribution correction: direct signup → Main Admin correction → audit trail
- [ ] Catalogue: price edit → public refresh; unpublished product hidden
- [ ] Import: CSV exact counts; re-import unchanged; XLSX 1 update/1 create
- [ ] Theme: draft preview ≠ published; publish persists after reload
- [ ] Subscription: first success, duplicate renewal, scheduled cancel
- [ ] Permissions: staff cross-billing deny; cross-merchant direct API deny
- [ ] Scale: 4,500 products searchable on mobile

### 5D — Responsive Polish
- [ ] Mobile `< 480px`: single-column, drawer nav, touch-friendly 40px+ targets
- [ ] Tablet `640–1024px`: sidebar drawer, table horizontal scroll or card fallback
- [ ] Desktop `≥ 1280px`: full shell, 2–3 column grids
- [ ] No horizontal overflow on public storefront on mobile

### 5E — Accessibility Pass
- [ ] All controls keyboard-reachable with visible focus rings
- [ ] Form labels explicit; errors announced
- [ ] Color never sole status indicator (text labels alongside badges)
- [ ] `prefers-reduced-motion` respected

### 5F — Required Submission Artifacts
- [ ] `fixtures/1050-products.csv` — 1,044 valid + 6 invalid/duplicate rows
- [ ] `fixtures/2-row-update.xlsx` — 1 update + 1 create
- [ ] `scripts/generate-products.ts` — repeatable 4,500-item seed
- [ ] Sample media: 4+ product photos, 1 video, 1 GLB model (source/license noted)
- [ ] Screen recording with timestamps for each demo scenario section

### 5G — README Completion
Must document:
- [ ] Overview + stack + architecture diagram (ASCII or mermaid)
- [ ] Prerequisites + install + environment variables
- [ ] DB setup: `prisma migrate dev`, `npm run seed`
- [ ] Demo accounts + passwords
- [ ] Import fixture files + expected outcomes table
- [ ] 4,500-item generator command
- [ ] Run / build / test commands
- [ ] Architecture: auth flow, RBAC model, tenant isolation strategy
- [ ] Payment simulator instructions + demo scenarios
- [ ] Performance measurement result + methodology
- [ ] Known limitations (simulated payments, demo storage, simplified AR, no real email/SMS)

### 5H — Final Acceptance Checklist
- [ ] All P0 functional requirements verified
- [ ] All 5 roles can only access their permitted views and records
- [ ] `creditedRepId` ≠ `followUpOwnerId` — proven by test
- [ ] Import: 1,044/6 first run; 0/0/1,044/6 re-run; 1/1 XLSX
- [ ] Duplicate renewal eventId → no double period extension
- [ ] Public catalogue reflects price/stock/theme changes on refresh
- [ ] `npm run test` → all critical tests pass with output visible in README
- [ ] Repo accessible; recording done with timestamps

---

## ✅ Confirmed Decisions

| # | Question | Answer |
|---|----------|--------|
| 1 | Architecture | **Decoupled** — Next.js + Express as separate services |
| 2 | Supabase | **User sets up** — create project + bucket before Day 1 |
| 3 | Media storage | **Local disk adapter** Days 1–2, **Supabase Storage** from Day 3 deploy |
| 4 | Start date | **Tuesday Nov 24** — deadline **Saturday Nov 28** |
| 5 | Deployment | After Day 3 → **Vercel** (frontend) + **Railway** (backend) + **Supabase** (DB + Storage) |

---

## 🚀 Deployment Setup (End of Day 3)

### Supabase (you set up before Day 1)
- Create project → copy `DATABASE_URL` (port 6543 + `?pgbouncer=true`) and `DIRECT_URL` (port 5432)
- Create Storage bucket: `aroma-media`
- Note your Supabase project URL + anon key + service role key

### Railway (backend, end of Day 3)
- Push `backend/` as a Railway service
- Set env vars: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `APP_URL` (Vercel URL), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET=aroma-media`, `DEMO_MODE=true`
- Railway gives a persistent Node.js runtime — no serverless timeout on CSV imports ✅

### Vercel (frontend, end of Day 3)
- Push `frontend/` as a Vercel project
- Set env vars: `NEXT_PUBLIC_API_URL` (Railway URL), `AUTH_SECRET`
- Configure `vercel.json` CORS headers if needed

> [!TIP]
> **Day 3 deployment order:** 1) Run `prisma migrate deploy` via Railway → 2) `npm run seed` on Railway → 3) Deploy frontend to Vercel → 4) Verify login + public storefront on live URLs
