# Aroma — Project Context & Implementation Handoff

This file is the working handoff for Antigravity. It records the verified
repository state as of 26 November 2026 and turns the source documents in
[`docs/`](./docs/) into the next implementation sequence.

## Product in one paragraph

Aroma is a multi-tenant digital catalogue SaaS. Merchants manage products and
publish a public storefront; sales reps acquire merchants through referral
links; platform admins govern merchants, attribution, and audit history. The
non-negotiable invariants are tenant isolation, role-based access control,
immutable referral credit separate from follow-up ownership, exact bulk-import
results, and idempotent payment-event processing.

## Architecture and constraints

| Layer | Implementation |
| --- | --- |
| Frontend | Next.js App Router, TypeScript, Tailwind, shadcn-style primitives |
| Backend | Express + TypeScript REST API |
| Data | PostgreSQL/Supabase accessed only through Prisma in the backend |
| Shared contracts | `@aroma/shared`: roles, permissions, Zod schemas, DTOs, SKU utility |
| Auth | JWT access token + rotating, database-backed HttpOnly refresh token |
| Deployment target | Vercel (frontend), Railway (backend), Supabase (Postgres + Storage) |

Frontend code must never call Prisma or the database. Every merchant-scoped
backend operation must derive `merchantId` from authenticated server context,
not a client request body/query field.

## Current verified state

### Complete

- Monorepo workspaces exist: `frontend`, `backend`, `packages/shared`.
- Prisma schema and the initial migration cover identity, merchants/stores,
  catalogue, sales/referrals, themes, feedback, plans/subscriptions, imports,
  and audit logs.
- Day 1 migration and seed have been applied; the preceding commit records
  verification of all seven demo logins.
- Backend auth is implemented: signup, login, logout, token refresh,
  authentication/authorization/validation/error middleware, and `/api/health`.
- Shared role/permission definitions, auth/product schemas, SKU normalization,
  and entitlement tests exist.
- Frontend has auth context, API client, role landing routes, shared shell,
  sidebar, and top bar.
- Marketing/auth UI was revised with the wave-grid hero, spotlight navigation,
  animated footer, and a matching auth layout. This UI revision is currently
  **uncommitted**; preserve it rather than overwriting it.

### Planned in the schema, but not implemented as domain modules

Only the auth router is mounted in `backend/src/server.ts`. Catalogue,
public-storefront, imports, sales, theme, media, feedback, billing, and audit
routers/services still need implementation. Existing `/app`, `/sales`,
`/platform`, and `/s/[storeSlug]` pages are shells/placeholders, not completed
feature UIs.

## Repository landmarks

| Need | Location |
| --- | --- |
| Product requirements | `docs/Aroma_Detailed_PRD.pdf` |
| Design rules | `docs/Aroma_Detailed_Design_Document.pdf` |
| Full day-by-day checklist | `docs/Aroma-5Day-Implementation-Plan.md` |
| Data model | `backend/prisma/schema.prisma` |
| Initial migration | `backend/prisma/migrations/20261124172632_init/migration.sql` |
| API entry/mount point | `backend/src/server.ts` |
| Auth implementation | `backend/src/modules/auth/` |
| Shared contracts/invariants | `packages/shared/src/` |
| Marketing pages/components | `frontend/src/app/page.tsx`, `frontend/src/components/landing/` |
| Auth UI | `frontend/src/app/(auth)/` |

## Demo identities

Seeded emails (all use the seed-script password, currently surfaced in the
login UI as `aroma1234`):

- `admin@aroma.com` — Main Admin
- `sales@aroma.com` — Sales Admin
- `repa@aroma.com`, `repb@aroma.com` — Sales Reps
- `merchant.a@aroma.com`, `merchant.b@aroma.com` — Merchant admins
- `staff@aroma.com` — Merchant staff

## Day-by-day execution plan

### Day 1 — Foundation — complete

Do not rebuild this layer. Before continuing, verify it still works:

1. Run Prisma migration/seed against the configured database.
2. Confirm every demo account authenticates and routes to the intended role
   workspace.
3. Keep the auth API contract stable while adding new domain routers.

Exit criteria already met: migration + seed work, and the seven demo logins
were verified.

### Day 2 — RBAC, catalogue, public storefront

Implement in this order:

1. Create the authorization/tenant-context service. Default-deny permissions;
   all repositories accept server-derived `merchantId`.
2. Add staff invite and membership/permission management with hashed, expiring,
   single-use invite tokens.
3. Build category/subcategory and product CRUD. Normalize SKU on every write;
   preserve `(merchantId, skuNormalized)` as the final unique guard; archive
   rather than hard-delete products.
4. Build public read-only routes that expose **published** catalogue/theme data
   only. Never expose merchant IDs, drafts, staff, payments, or tokens.
5. Replace merchant and storefront placeholders with catalogue/category/product
   UI, loading/empty/error states, and SSR/no-store public reads.
6. Write the cross-tenant integration test before calling this day complete.

Done when Merchant A cannot access Merchant B data by direct API request and a
public store shows published products only.

### Day 3 — imports, sales/referrals, deployment

1. Implement the deterministic import pipeline: validation, in-file duplicate
   checks, CREATE/UPDATE/UNCHANGED classification, transactional batched
   upsert, persisted per-row results, and rejection CSV.
2. Add both fixture files with exact expected results: initial 1,050-row CSV =
   **1,044 created / 6 rejected**; re-import = **0 created / 0 updated /
   1,044 unchanged / 6 rejected**; 2-row XLSX = **1 updated / 1 created**.
3. Implement SalesRep, lead, referral, dashboard, and correction APIs/UI.
   `creditedRepId` is immutable referral credit. `followUpOwnerId` can change
   independently and must never overwrite credit.
4. Add audit records for attribution corrections.
5. Deploy backend to Railway, migrate + seed there, deploy frontend to Vercel,
   and verify live auth and storefront routes.

Done when import counts match exactly and reassignment from Rep A to Rep B does
not change Rep A's referral credit.

### Day 4 — themes, media, feedback, subscriptions

1. Implement draft versus published theme JSON. Publishing promotes the draft,
   increments version, stores timestamp, and is the only data public storefront
   reads.
2. Add media upload/reorder/delete with MIME/size checks and Supabase Storage.
   Store metadata/keys only; never binary files in Postgres.
3. Implement the payment-event inbox/state machine. `PaymentEvent.eventId` is
   the idempotency guard; duplicate events must return the original result and
   not mutate subscription dates twice.
4. Add server-side entitlement resolution/enforcement, then theme/media/billing
   and feedback UIs. Starter-plan restrictions must be enforced by APIs too.

Done when theme publish survives refresh, all seven payment-event scenarios
transition correctly, and a duplicate renewal cannot extend a period twice.

### Day 5 — scale, test, polish, submit

1. Add a deterministic 4,500-product generator and measure paginated-search
   p50/p95 (target API p95 below 500 ms).
2. Finish unit, integration, and Playwright coverage defined in the plan.
   Prioritize tenant isolation, permission denials, import counts, attribution,
   payment idempotency, and public visibility rules.
3. Perform responsive, accessibility, loading/error/empty-state, and
   `prefers-reduced-motion` passes.
4. Complete README: setup, env vars, seed/demo accounts, test commands,
   fixtures/results, performance methodology, architecture, limitations.
5. Record every required demo scenario with timestamps.

## Development commands

From repository root:

```powershell
npm run dev
npm run build
npm run seed --workspace @aroma/backend
npm run test --workspace @aroma/shared
```

Backend-only commands:

```powershell
npm run prisma:migrate --workspace @aroma/backend
npm run prisma:deploy --workspace @aroma/backend
npm run test:integration --workspace @aroma/backend
```

## Local Windows/OneDrive note

This repository currently lives under `OneDrive\Desktop`. Windows/OneDrive can
lock Next's generated `trace` file, causing `EPERM` on `frontend\.next*\trace`.
Also port 3000 is currently used by another app. Stop stale Next processes,
clear only generated `.next*` directories, and use a free port (for example
3012). If locks persist after no server is running, pause OneDrive sync or move
the working copy to a non-synced path such as `C:\dev\metahud`.

## Guardrails for future agents

- Do not discard existing uncommitted UI work.
- Do not weaken tenant scoping or trust client-provided merchant IDs.
- Do not combine referral credit and follow-up ownership.
- Do not implement subscription logic without idempotency tests.
- Keep public APIs deliberately narrow and published-data-only.
- Use the detailed plan in `docs/Aroma-5Day-Implementation-Plan.md` as the
  acceptance checklist; this file is the fast operational summary.
