# Aroma — Day 2 & Day 3 Combined Execution Plan

This document outlines the detailed technical specifications, architectural invariants, API contracts, UI workflows, and testing criteria for executing **Day 2 (Catalogue, Staff/RBAC, Public Storefront)** and **Day 3 (Bulk Imports, Sales/Referrals, Platform Admin, and Deployment Readiness)**, alongside **Steep Design System UI refinements**.

---

## 1. Architectural Invariants & Guardrails

1. **Default-Deny RBAC & Tenant Isolation**:
   - The frontend never connects to Prisma or the database directly.
   - All merchant-scoped mutations and queries derive `merchantId` strictly from verified server auth context (`req.merchant.merchantId`), never blindly trusting user-supplied parameters from query or body.
2. **SKU Normalization & Tenant Scope**:
   - Product SKU uniqueness is scoped to `(merchantId, skuNormalized)`.
   - Normalization (trimming and lowercase folding via `@aroma/shared`) must occur on every write and lookup.
   - The same SKU across two merchants represents two completely independent products.
3. **Public Storefront Data Boundary**:
   - Public routes (`/s/[storeSlug]`) project **only** `PUBLISHED` products and published themes.
   - Never leak internal IDs, draft products, staff lists, audit logs, or payment details.
4. **Referral Attribution Immutability**:
   - `creditedRepId` (who sourced the merchant) is immutable upon signup.
   - `followUpOwnerId` (who works the lead) can be freely assigned and reassigned by Sales Admin without altering referral attribution.
   - Only Main Admin can correct attribution, which creates an immutable audit trail entry.
5. **Deterministic Import Pipeline**:
   - Exactly follows the PRD spec:
     - 1,050-row CSV: **1,044 created, 6 rejected** (2 duplicate SKUs in file + 4 validation errors).
     - Re-import of same CSV: **0 created, 0 updated, 1,044 unchanged, 6 rejected**.
     - 2-row XLSX: **1 updated, 1 created**.
     - Generates downloadable CSV rejection report with row numbers and exact reasons.

---

## 2. Phase-by-Phase Execution Plan

```mermaid
flowchart TD
    subgraph Day 2: Core Catalogue & Public Storefront
        D2_1[1. Staff Invites & Tenant Context Service] --> D2_2[2. Category & Product API Modules]
        D2_2 --> D2_3[3. Public Storefront API Module]
        D2_3 --> D2_4[4. Merchant Catalogue UI]
        D2_4 --> D2_5[5. Public Customer Storefront UI]
        D2_5 --> D2_6[6. Cross-Tenant & Staff Isolation Tests]
    end

    subgraph Day 3: Bulk Imports & Sales Attribution
        D2_6 --> D3_1[7. Import Engine: csv-parse + ExcelJS]
        D3_1 --> D3_2[8. Fixtures: 1,050 CSV & 2-row XLSX]
        D3_2 --> D3_3[9. Import Center UI & Rejection Download]
        D3_3 --> D3_4[10. Sales & Referral Engine]
        D3_4 --> D3_5[11. Sales & Main Admin Workspaces UI]
        D3_5 --> D3_6[12. Sales Attribution & Import Tests]
    end

    subgraph UI Refinements & Polish
        D3_6 --> UI_1[13. Steep Dark Token Harmonization]
        UI_1 --> UI_2[14. Responsive Shell, Skeletons & Empty States]
    end
```

---

### Phase 1: Day 2 — Staff Invites, RBAC & Tenant Context Backend

- **Directory**: `backend/src/modules/staff/`
- **Endpoints**:
  - `GET /api/store/staff`: List staff memberships for the active merchant.
  - `POST /api/store/invites`: Create staff invite with hashed, expiring (7 days), single-use token and assigned permissions (e.g. `CATALOG_READ`, `CATALOG_WRITE`, `CATEGORY_WRITE`).
  - `POST /api/store/invites/accept`: Unauthenticated acceptance endpoint with token, binding existing or new user to the merchant tenant.
  - `PATCH /api/store/staff/:id/permissions`: Client Admin updates staff permissions (strictly disallowing `BILLING_*` assignment).
- **Security Check**:
  - Verify that `CLIENT_STAFF` users cannot access billing or manage permissions.

---

### Phase 2: Day 2 — Category & Product Backend Modules

- **Directory**: `backend/src/modules/catalogue/`
- **Category Endpoints**:
  - `GET /api/catalog/categories`: Tree/list view scoped by `merchantId`.
  - `POST /api/catalog/categories`: Create category (auto-slug generated).
  - `PATCH /api/catalog/categories/:id`: Rename, reorder.
  - `DELETE /api/catalog/categories/:id`: Safe deletion with dependent product check.
  - Nested subcategory endpoints: `/api/catalog/categories/:id/subcategories`.
- **Product Endpoints**:
  - `GET /api/catalog/products`: Paginated, searchable (name and normalized SKU), filterable by category, stock status (`ALL`, `IN_STOCK`, `OUT_OF_STOCK`), and product status (`DRAFT`, `PUBLISHED`, `ARCHIVED`).
  - `POST /api/catalog/products`: Validate with `@aroma/shared` Zod schema, trim & case-fold SKU, ensure `(merchantId, skuNormalized)` uniqueness.
  - `GET /api/catalog/products/:id`: Tenant-scoped product detail with category and media relations.
  - `PATCH /api/catalog/products/:id`: Update fields; if SKU is edited, re-normalize and check uniqueness.
  - `POST /api/catalog/products/:id/publish` & `unpublish`: Toggle publication state.
  - `DELETE /api/catalog/products/:id`: Soft-delete (`ARCHIVED`).

---

### Phase 3: Day 2 — Public Storefront Backend

- **Directory**: `backend/src/modules/storefront/`
- **Endpoints**:
  - `GET /api/public/stores/:slug`: Store details + published theme settings (never returns draft theme or merchant internal IDs).
  - `GET /api/public/stores/:slug/categories`: Published hierarchy.
  - `GET /api/public/stores/:slug/products`: Paginated public catalog. Enforces:
    - `storeId` matches store slug.
    - `status: PUBLISHED`.
    - Safe public DTO fields: `id`, `name`, `slug`, `sku` (optional), `description`, `price`, `stock` (or boolean availability flag), `category`, `media`.
  - `GET /api/public/stores/:slug/products/:productSlug`: Single product public view.

---

### Phase 4: Day 2 — Merchant & Public Storefront Frontend UI

- **Merchant Catalogue UI** (`frontend/src/app/(merchant)/app/`):
  - `/app/catalog`: Dense operational table with search input (300ms debounce), category selector, stock badge filter, pagination bar (25/50 items per page), and actions dropdown (Edit, Publish/Unpublish, Archive).
  - `/app/catalog/new` & `/app/catalog/[id]`: Two-column editorial/operational layout:
    - Left (65%): Title, SKU, description, price, stock quantity.
    - Right (35%): Category/Subcategory select, publish status badge, quick actions.
  - `/app/categories`: Category manager with inline edit, order controls, and subcategory pills.
  - `/app/staff`: Invite modal with permission toggles (Catalogue Read, Catalogue Write, Category Write, Media Write), active team list, pending invites list.
- **Public Storefront UI** (`frontend/src/app/s/[storeSlug]/`):
  - SSR/Server Component fetching from public API with `cache: 'no-store'` so merchant price/stock updates reflect immediately on refresh.
  - Mobile-first, responsive customer browsing:
    - Header with store name/logo and category navigation tabs.
    - Search bar and Grid/List view toggle.
    - Product cards: Media placeholder/image, product name, price formatted as currency, and explicit **"Out of stock"** badge when stock = 0.
  - `/s/[storeSlug]/p/[productSlug]`: Product details page with image gallery and availability status.

---

### Phase 5: Day 2 — Cross-Tenant Verification & Integration Tests

- **File**: `backend/tests/integration/tenant-isolation.test.ts`
- **Test Scenarios**:
  1. Merchant A and Merchant B with the same SKU (`CH-001`) having different names and prices.
  2. Verify Merchant A cannot access Merchant B's products or categories via `/api/catalog/*` (returns 403 or 404).
  3. Verify Client Staff with `CATALOG_READ` cannot mutate products (`CATALOG_WRITE` required) and cannot access billing (`403 Forbidden`).
  4. Verify public endpoint `/api/public/stores/demo-furniture/products` never exposes unpublished drafts or Merchant B products.

---

### Phase 6: Day 3 — Bulk Imports Engine & Test Fixtures

- **Directory**: `backend/src/modules/imports/`
- **Import Engine (9-step pipeline)**:
  1. Validate file extension (`.csv`, `.xlsx`) and MIME type.
  2. Parse headers: `sku, name, category, subcategory, price, stock`.
  3. Normalize SKU (trim + lowercase) and numeric values (price $\ge 0$, stock integer $\ge 0$).
  4. Detect duplicate SKUs *within the uploaded file* (first occurrence passes, subsequent duplicates rejected with row number and reason).
  5. Resolve category & subcategory per tenant (auto-create or match).
  6. Classify against existing DB records:
     - SKU doesn't exist $\rightarrow$ `CREATE`.
     - SKU exists with differing values $\rightarrow$ `UPDATE`.
     - SKU exists with identical values $\rightarrow$ `UNCHANGED`.
  7. Transactional batched upsert (100–250 rows).
  8. Persist `ImportJob` status and `ImportRowResult` for every row.
  9. Generate in-memory/downloadable CSV rejection report (`rowNumber, sku, reason`).
- **Test Fixtures** (`fixtures/`):
  - `fixtures/1050-products.csv`:
    - 1,044 valid unique rows.
    - 2 duplicate SKU rows.
    - 4 validation error rows (e.g. negative price, fractional stock, missing SKU, missing name).
    - **Target outcome**: 1,044 created, 6 rejected.
    - **Re-import outcome**: 0 created, 0 updated, 1,044 unchanged, 6 rejected.
  - `fixtures/2-row-update.xlsx`:
    - 1 existing SKU with modified price/stock (`UPDATED`).
    - 1 brand new SKU (`CREATED`).
    - **Target outcome**: 1 updated, 1 created.
- **Import UI** (`frontend/src/app/(merchant)/app/imports/page.tsx`):
  - Drag-and-drop file upload dropzone.
  - Summary metrics: Total, Created, Updated, Unchanged, Rejected.
  - Rejection table with "Download Rejection Report" button.
  - History table of previous import jobs.

---

### Phase 7: Day 3 — Sales, Referrals & Attribution Module

- **Directory**: `backend/src/modules/sales/`
- **Endpoints**:
  - `SalesRep` setup: Unique non-guessable referral token per rep (e.g. `repa`, `repb`).
  - `GET /api/sales/dashboard`: Sales Admin view — team member list, lead conversion counts, follow-up assignment queue.
  - `GET /api/sales/referrals`: Rep view — personal referral link (`/signup?ref=TOKEN`), credited signups, paid conversion status.
  - `GET /api/sales/leads` & `PATCH /api/sales/leads/:id/assignment`: Reassign `followUpOwnerId` to another rep. **Invariant:** `Merchant.creditedRepId` remains unchanged.
  - `POST /api/platform/referrals/:id/correction`: Main Admin endpoint to reassign `creditedRepId`. Must write to `AuditLog` (recording `actorUserId`, `merchantId`, `action: "ATTRIBUTION_CORRECTION"`, previous rep, new rep, and reason).
- **Sales UI** (`frontend/src/app/(sales)/sales/`):
  - Rep View: "Copy Referral Link" button, table of acquired merchants with conversion badges (`Pending Payment` vs `Paid`).
  - Sales Admin View: Team breakdown, follow-up assignment modal.
- **Platform Admin UI** (`frontend/src/app/(platform)/platform/`):
  - `/platform/merchants`: List merchants, plan override, account status toggle (`ACTIVE` / `SUSPENDED`).
  - Attribution correction modal with required reason field.
  - `/platform/audit`: Audit history timeline showing actor, action, timestamp, and before/after snapshot.

---

### Phase 8: UI Refinements & Steep Design Token Pass

- **Visual Tokens**:
  - Canvas: `#121212`
  - Elevated Panel: `#1A1A1A`
  - Subtle Border: `#252525`
  - Primary Text: `#E7E7E7`
  - Muted Text: `#898989`
  - Brand Accent: `#4D2F87`
- **Typography & Components**:
  - Newsreader display serif for titles; Inter for dense operational tables and controls.
  - Capsule buttons (`rounded-capsule`), hairline borders, clear focus indicators.
  - Table row and card skeletons during loading states.
  - Action-oriented empty states (e.g., "No products yet — add your first product or import a CSV").
  - Field-level validation messages and toast alerts for mutations.

---

## 3. Acceptance Verification Checklist

- [ ] **Cross-Tenant Isolation**: Merchant A cannot access or mutate Merchant B's data via direct API calls.
- [ ] **Staff Permissions**: Staff without `CATALOG_WRITE` cannot modify products; staff cannot access billing.
- [ ] **Public Storefront**: Renders published products only; reflecting price/stock edits immediately upon refresh.
- [ ] **Bulk Import**: Exact fixture counts match (1,044/6 on initial import; 0/0/1,044/6 on re-import; 1/1 on XLSX).
- [ ] **Attribution Integrity**: Reassigning a lead from Rep A to Rep B preserves Rep A's referral credit.
- [ ] **Audit Trail**: Attribution correction creates an immutable audit entry with actor, old/new rep, and reason.
- [ ] **Design Harmony**: Steep dark tokens are consistently applied across merchant, sales, and platform workspaces.
