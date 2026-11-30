# Aroma — Submission Demo Cases

The recording script for the final submission. Every case is grounded in state
that is **verified in the live database** (counts, fixture results, test
results noted below the cases). Follow them in order for the screen recording;
timestamps are suggested, not fixed.

---

## Pre-flight (T-2 min)

- Backend on `:4000` (`npm run dev --workspace @aroma/backend`), frontend on
  `:3000` (`npm run dev --workspace @aroma/frontend`).
- DB: Supabase Postgres (4,500 products under Demo Furniture).
- All passwords: `aroma1234`.

| # | Persona | Login | Lands in |
|---|---|---|---|
| 1 | Main Admin | `admin@aroma.com` | `/platform` |
| 2 | Sales Admin | `sales@aroma.com` | `/sales` |
| 3 | Sales Rep A | `repa@aroma.com` | `/sales` |
| 4 | Sales Rep B | `repb@aroma.com` | `/sales` |
| 5 | Merchant A (Owner, Pro) | `merchant.a@aroma.com` | `/app` |
| 6 | Merchant B (Owner, Starter) | `merchant.b@aroma.com` | `/app` |
| 7 | Staff (limited) | `staff@aroma.com` | `/app` |

---

## Case 1 — RBAC: one SSO, seven personas (0:00–3:00)

Log in sequentially as each persona; each lands in their own workspace with a
**different** visible nav:

- Admin → Platform (Merchants, Sales, Audit)
- Sales Admin/Reps → Sales (Referrals, Leads, Team, Dashboard)
- Merchants/Staff → Merchant (Catalog, Categories, Imports, Theme, Media,
  Feedback, Staff, Billing)
- Staff: note **Billing and Theme are hidden** (restricted permission set)

**Shows:** role-based access control with default-deny; permission-filtered
nav. Evidence: sidebar contents differ per role.

## Case 2 — Merchant Studio, live hub (3:00–5:00)

As `merchant.a`: `/app` hub loads **real numbers** (not hardcoded):

- Catalog inventory = **4,500** (live from `/api/catalog/products?pageSize=1`)
- Collections = live category count
- Theme boundary = **Published**/Draft state + grid config
- Storage plan = **Pro** (live from `/api/billing/subscription`)

Switch the store to **Merchant B** (if multi-store membership exists) or log
in as `merchant.b`: the same cards now show **Starter** — same UI, different
tenant data. **Shows:** live-data dashboards + tenant scoping.

## Case 3 — Catalogue at scale (5:00–9:00)

`/app/catalog` on Demo Furniture's **4,500 SKUs**:

1. Paginated table (25/page), page through, use search `SCALE-0` →
   thousands of rows, sub-second page fetches.
2. Filter by category / stock / status; toggle a product
   **Unpublish** → see its status badge flip.
3. Open a product (`/app/catalog/[id]`): SKU badge, media grid, category
   picker, price/stock edit.
4. `/app/categories`: category tree with subcategories, add/rename/delete.

**Shows:** scale (4,500 products), SKU normalization
(`(merchantId, skuNormalized)` unique guard), publish boundary.

## Case 4 — Theme draft vs. published boundary (9:00–11:30)

1. `/app/theme`: edit **draft** — color, font pair, banner text, grid
   density. Live preview on the right updates instantly.
2. **Do NOT publish yet.** Open `/s/demo-furniture` (or whatever the slug
   is) in a second tab — storefront still shows the **published** theme.
3. Publish from the editor (version increments, timestamp recorded).
4. Refresh the storefront — it now shows the new theme.

**Shows:** the exact Day-4 invariant: edits never touch the live storefront
until an explicit publish; public reads are published-only.

## Case 5 — Bulk imports engine, exact fixtures (11:30–14:30)

`/app/imports`. Three fixture jobs are already in the history (replay them or
show the persisted results):

| File | Total | Created | Updated | Unchanged | Rejected |
|---|---|---|---|---|---|
| `1050-products.csv` (1st run) | 1,050 | **1,044** | 0 | 0 | **6** |
| `1050-products.csv` (re-run) | 1,050 | 0 | 0 | **1,044** | 6 |
| `2-row-update.xlsx` | 2 | **1** | **1** | 0 | 0 |

Open the **rejection report** for the CSV run (6 rejected rows with reasons),
download the rejection CSV. **Shows:** deterministic pipeline, idempotent
re-import, in-file duplicate SKU detection, exact-count guarantee.

## Case 6 — Media entitlements: Pro vs. Starter (14:30–16:00)

1. As `merchant.a` (Pro): `/app/media` — add photos up to **10** per product.
2. As `merchant.b` (Starter): same screen is capped at **2** — the 3rd
   upload returns **403** from the API (server-enforced, not just UI).

**Shows:** server-side entitlement resolver gating capabilities by plan.

## Case 7 — Referral attribution: credit is immutable (16:00–19:00)

1. `repa`: `/sales` → copy **Rep A's referral link** (token pinned to the rep).
2. Unauthenticated: open that link → `/signup?ref=…`, create a store →
   backend validates the token, creates a Referral with `creditedRepId = A`.
3. `sales@aroma.com` → `/sales/leads`: reassign the **follow-up owner** to
   Rep B. Note: `followUpOwnerId` moves, **`creditedRepId` does not**.
4. `admin` → `/platform/audit`: the reassignment (and any attribution
   correction) appears as an **immutable audit entry** with actor + diff.

**Shows:** the Day-3 invariant — referral credit and follow-up ownership are
separate, credit never overwrites.

## Case 8 — Payment simulator: 7 scenarios + idempotency (19:00–22:00)

`/app/billing` → ⚡ **Payment Simulator**. Dispatch each scenario and show the
resulting subscription state + payment record:

1. `FIRST_PAYMENT_SUCCEEDED` → ACTIVE, period set
2. `FIRST_PAYMENT_FAILED` → PENDING
3. `RENEWAL_SUCCEEDED` → period +30 days
4. `RENEWAL_FAILED` → PAST_DUE
5. `RETRY_SUCCEEDED` → ACTIVE
6. `CANCEL_REQUESTED` → `cancelAtPeriodEnd`
7. `PLAN_CHANGE_SCHEDULED` → `nextPlanId` + effective date

Then the **critical one**: dispatch the **same `eventId` twice** → second call
returns `DUPLICATE`, and the period end is **unchanged** (no double
extension). **Shows:** the idempotency guard (55/55 suite covers this).

## Case 9 — Platform governance (22:00–24:00)

`admin` → `/platform/merchants`:

- Suspend a merchant → its storefront immediately hides (published data only
  for ACTIVE tenants); reactivate → back.
- Attribution correction modal → writes the immutable audit row.
- `/platform/audit`: full timeline with actor, before/after, timestamps.

## Case 10 — Public storefront, unauthenticated (24:00–26:00)

`/s/<storeSlug>`:

- Renders the **published** theme (colors, banner, grid density) — no login.
- Product cards: published + in-stock only; search + category filters over
  4,500 rows.
- Open a product detail → feedback form → submit → it lands in the merchant's
  `/app/feedback` inbox (strict tenant isolation: other merchants don't see
  it).

## Case 11 — Security spot-checks (26:00–28:00, terminal)

```bash
# Cross-tenant: merchant A's token against merchant B's catalog → 403
curl -H "Authorization: Bearer <merchantA_jwt>" -H "x-merchant-id: <merchantB_id>" \
  "http://localhost:4000/api/catalog/products"

# Public endpoint exposes no merchant ids / drafts / staff
curl "http://localhost:4000/api/public/stores/<slug>/products"
```

**Shows:** tenant isolation enforced server-side, public API is
published-data-only.

## Case 12 — Performance at scale (28:00–30:00, terminal)

```bash
npx tsx backend/scripts/benchmark.ts
```

Read off the p50/p95 table (5 scenarios on 4,500 rows) + the `EXPLAIN ANALYZE`
engine times. **Shows:** the scale + latency target.

---

## Verified-state notes (for the README cross-references)

- **4,500 products** seeded under Demo Furniture (4,212 published / 288
  draft — the 8% draft ratio is what demonstrates the storefront boundary at
  scale). `npx tsx backend/scripts/seed-4500.ts`.
- **Import fixtures** verified in DB: `1050-products.csv` 1st run
  1,044 created / 6 rejected; re-run 0/0/1,044/6; `2-row-update.xlsx`
  1 created / 1 updated.
- **Integration tests:** `npm run test:integration --workspace @aroma/backend`
  → **55/55** across 7 suites (staff, catalogue, storefront, imports, sales,
  theme, day4). day4 P2028 flakiness fixed by P2028-aware transaction retry
  in `billingService.ts`.
- **DB pooler:** runtime `DATABASE_URL` must be the Supabase **session**
  pooler (port 5432, no `pgbouncer=true`) — see `CONTEXT.md`. The old
  transaction pooler made every query cost ~10s.

## Known limitations (state these out loud)

- Payments are **simulated** (simulator UI, no real PSP).
- Storage is **local disk** in dev; Supabase Storage in prod config.
- AR viewer is a simplified model viewer, not a bespoke AR pipeline.
- No real email/SMS delivery — invites and feedback are stored, not sent.
- Benchmark latencies include **cross-region WAN latency** to Supabase
  (ap-northeast-2); the `EXPLAIN ANALYZE` section isolates pure engine time.
