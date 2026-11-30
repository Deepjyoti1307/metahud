# Aroma — Manual Recording Script

You drive the mouse, this drives the order. ~25 min total. Both servers must be
up: `npm run dev` in `backend/` and `frontend/`. DB has 4,500 products
(seed applied) and the import fixtures already in history.

> **Before recording:** `git pull`, then `npx ts-node backend/scripts/seed-4500.ts`
> (idempotent — it just verifies 4,500). Use **incognito** (kills the
> `fdprocessedid` extension warning). If you see "Too many requests" on login,
> restart the backend — the rate limiter is 20 logins / 15 min.

## Setup (before you hit record)

- Chrome/Firefox at 100% zoom, window ~1440×900
- DevTools closed, extensions muted (incognito)
- Terminal ready with: `npx ts-node backend/scripts/benchmark.ts` (case 12)
- All passwords: **aroma1234**

Tip: if a page feels slow, that's the WAN DB (Supabase is in Japan) — let
skeletons finish; it looks fine on camera.

---

## Case 1 — RBAC: one SSO, seven personas (3 min)

1. Log in as `admin@aroma.com` → lands on **/platform** — sidebar shows
   Merchants / Sales / Audit only
2. Log out, `sales@aroma.com` → **/sales** — Referrals / Leads / Team
3. `repa@aroma.com` → **/sales** (same workspace, different data)
4. `merchant.a@aroma.com` → **/app** — full merchant sidebar
5. `staff@aroma.com` → **/app** — **point out: no Billing, no Theme in the
   sidebar**, and the hub shows "Restricted" cards for those two (RBAC)
6. `merchant.b@aroma.com` → **/app** — second tenant, same UI, different data

Say out loud: "Same sign-on. The shell and sidebar filter themselves to the
role's permissions — the backend still enforces every action regardless."

## Case 2 — Live merchant hub (2 min)

1. As `merchant.a` on **/app**: all four metric cards are **live** —
   "Catalog Inventory" shows **4,500**, plan card shows **Pro**
2. Log in as `merchant.b` instead: same page now shows **Starter** and a
   smaller product count

Say: "No hardcoded numbers — every card is a live API read scoped to the
active store."

## Case 3 — Catalogue at scale (4 min)

1. `merchant.a` → **/app/catalog**: 4,500 SKUs, table paginated 25/page
2. Search `SCALE-0` → thousands of results; click **Next** through a few
   pages
3. Filter: Category dropdown + status = Published
4. On any row: **Unpublish** → status badge flips PUBLISHED → DRAFT
5. Click a product name → detail page: SKU badge, media grid, price/stock
6. **/app/categories**: hierarchy with subcategories

## Case 4 — Theme draft vs published boundary (2 min)

1. **/app/theme**: change a color + banner text → right-side live preview
   updates instantly. Note the version badge
2. **Do NOT publish yet.** Second tab: `/s/<store-slug>` → storefront still
   shows the old published theme
3. Back in the editor: **Publish** → confirm in the dialog → version bumps
4. Refresh storefront tab → new theme live

Say: "Editing the draft never touches the live storefront. Publishing is
the only promotion — that's the invariant."

## Case 5 — Bulk imports, exact fixtures (3 min)

1. **/app/imports** → the page now loads cleanly (no red banner). Import
   History shows three jobs already in the DB. Click the CSV job, show the
   metrics strip:
   - `1050-products.csv` 1st run: **1,044 created / 6 rejected**
   - re-run: **0 / 0 / 1,044 unchanged / 6** (idempotent)
   - `2-row-update.xlsx`: **1 created / 1 updated**
2. Click the CSV row → rejection table (6 rows with reasons) →
   "Download rejection CSV"
3. Optional live proof: upload `1050-products.csv` again via the dropzone →
   same 1,044/6 numbers, zero duplicates

## Case 6 — Media entitlements Pro vs Starter (1.5 min)

1. `merchant.a` (Pro) → **/app/media**: can add up to **10** photos/product
2. `merchant.b` (Starter) → **/app/media**: capped at **2** — try a 3rd
   upload: API returns **403** (server-enforced)

## Case 7 — Referral credit is immutable (3 min)

1. `repa` → **/sales**: copy the **Referral Link** (token pinned to Rep A)
2. Log out → **/signup?ref=<token>** (the copied link) → create a store →
   backend credits **Rep A** (Referral record with `creditedRepId`)
3. `sales@aroma.com` → **/sales/leads**: reassign **follow-up owner** to
   Rep B → note in the UI that credit still says A
4. `admin` → **/platform/audit**: the reassignment appears as an immutable
   audit row with actor + diff

Say: "`creditedRepId` can never move; only `followUpOwnerId` can."

## Case 8 — Payment simulator: 7 scenarios + idempotency (3 min)

`merchant.a` → **/app/billing** → **⚡ Payment Simulator** button:

1. Pick each scenario from the dropdown, click **New ID**, **Dispatch
   Event**, read the response:
   - FIRST_PAYMENT_SUCCEEDED → ACTIVE, period set
   - FIRST_PAYMENT_FAILED → PENDING
   - RENEWAL_SUCCEEDED → period +30 days
   - RENEWAL_FAILED → PAST_DUE
   - RETRY_SUCCEEDED → ACTIVE
   - CANCEL_REQUESTED → cancels at period end
   - PLAN_CHANGE_SCHEDULED → next plan scheduled
2. **The money shot**: pick any scenario, **do NOT click New ID** (same
   event ID), Dispatch twice:
   - 1st: `PROCESSED`
   - 2nd: `DUPLICATE` — and the "Billing Period End" card did **not** move

## Case 9 — Platform governance (1.5 min)

`admin` → **/platform/merchants**:

- Suspend `merchant.b` → its storefront immediately hides (only ACTIVE
  tenants serve public data); reactivate → back
- Attribution correction modal → writes an immutable audit entry
- **/platform/audit**: full timeline, actor, before/after

## Case 10 — Public storefront, no login (2 min)

1. Private/incognito tab: `/s/<store-slug>` — published theme, products
   (published + in-stock only), search + category filter over 4,500
2. Open a product → fill the **feedback form** → submit
3. Merchant tab: **/app/feedback** → the inquiry just landed (tenant-isolated)

## Case 11 — Cross-tenant proof in terminal (1.5 min)

```bash
# Log in as merchant.a, grab its JWT + merchant id (from /api/auth/me)
# Then ask for merchant B's catalog with A's token:
curl -i -H "Authorization: Bearer <A_JWT>" -H "x-merchant-id: <B_ID>" \
  "http://localhost:4000/api/catalog/products"
# → 403 Forbidden

# Public endpoint exposes no drafts / merchant ids:
curl "http://localhost:4000/api/public/stores/<slug>/products" | head
```

## Case 12 — Performance at scale (2 min, terminal)

```bash
npx ts-node backend/scripts/benchmark.ts
```

Read the table. Two honest lines to say:
- **Engine**: `EXPLAIN ANALYZE` shows ~2 ms on 4,500 rows — that's the DB
- **Your numbers**: p95 includes the cross-region WAN round-trip to
  Supabase (ap-northeast-2), so ~0.5–2 s locally; a closer region removes
  that floor

## Sign-off (30 s)

`npm run test:integration --workspace @aroma/backend` → **55/55** across 7
suites. Then wrap: tenant isolation, attribution immutability, import
determinism, payment idempotency all covered by the suite.

---

## Automated alternative

`node frontend/e2e/record-submission.mjs` (from `frontend/`, Playwright)
walks all 12 cases in a real browser and captures a video + 28 timestamped
screenshots + a pass/fail `timeline.json` into `recordings/`. Use it to
generate the raw footage, then narrate over it.

## If something stalls

| Symptom | Fix |
|---|---|
| 400s in the hub/pages | log out/in (merchant context re-attaches) |
| "Too many requests" on login | restart backend (`npm run dev`) — limiter is 20/15 min |
| page stuck on skeletons | normal with the Japan DB; wait ~5 s |
| "No products found" on catalogue | `npx ts-node backend/scripts/seed-4500.ts` then refresh |
| video feels slow | record at your normal speed; the slow parts double as "real-time load" proof |
