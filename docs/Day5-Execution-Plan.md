# Aroma — Day 5 Execution Plan: Scale, Benchmarks, Deployment & Final Documentation

This document outlines the detailed execution plan for **Day 5** of the Metahud Assessment. It specifies the 4,500-product scale seed pipeline, performance benchmarking ($p50$/$p95$ query latency), deployment configurations (Railway backend & Vercel frontend), and comprehensive README documentation.

---

## 1. Day 5 Objectives & Acceptance Criteria

```mermaid
flowchart TD
    subgraph Day 5 Execution Sequence
        P1[1. 4,500-Product Scale Generator] --> P2[2. Performance & Latency Benchmark]
        P2 --> P3[3. Deployment Readiness: Railway & Vercel]
        P3 --> P4[4. Comprehensive Project README]
        P4 --> P5[5. Final Acceptance & Submission Verification]
    end
```

### Non-Negotiable Acceptance Targets
1. **4,500 Products at Scale**:
   - Seed script creates exactly 4,500 distinct product records for a single merchant (`Demo Furniture`).
   - Distributed across realistic categories (Living Room, Bedroom, Dining, Office, Lighting, Decor).
   - Valid SKU generation adhering to `@aroma/shared` normalization rules.
2. **Search Latency Target (< 500 ms)**:
   - Paginated catalog query across 4,500 products with filtering/sorting.
   - Record actual $p50$ and $p95$ response times on live PostgreSQL.
3. **Deployment Readiness**:
   - Railway configuration (`Procfile` or `railway.json`) for Express REST API on port 4000.
   - Vercel configuration (`vercel.json`) for Next.js App Router frontend on port 3000.
4. **Authoritative README**:
   - Monorepo architecture & data flow diagrams.
   - 7 Demo Accounts table with pre-seeded credentials.
   - 55/55 integration test results breakdown.
   - Bulk import exact fixture outcomes table (1,044 created / 6 rejected).
   - Payment simulator testing scenarios guide.

---

## 2. Phase-by-Phase Technical Specifications

### Phase 1: 4,500-Product Scale Generator (`backend/scripts/seed-4500.ts`)
- **Target**: Populate `Demo Furniture` (`merchantAId`) with 4,500 products.
- **Batch Processing**:
  - Insert products in batches of 500 using Prisma `createMany` for optimal database throughput and minimal connection overhead.
  - Generate normalized SKUs (`SCALE-00001` to `SCALE-04500`).
  - Realistic prices ($19.99 to $1,499.00), realistic stock counts (1 to 250), and proper category/subcategory mappings.
- **Verification Query**:
  ```sql
  SELECT COUNT(*) FROM "Product" WHERE "merchantId" = '<DEMO_FURNITURE_ID>';
  ```
  Expected result: `>= 4,500`.

---

### Phase 2: Performance Benchmark & Latency Profiling (`backend/scripts/benchmark.ts`)
- **Query Scenarios Tested**:
  1. **Unfiltered Paginated Catalog**: `GET /api/catalog/products?page=1&pageSize=20` (First page).
  2. **Deep Pagination**: `GET /api/catalog/products?page=50&pageSize=20` (Offset 1,000).
  3. **Full-Text Name / SKU Search**: `GET /api/catalog/products?q=Desk&page=1&pageSize=20`.
  4. **Category Filtered Query**: `GET /api/catalog/products?categoryId=<ID>&page=1&pageSize=20`.
  5. **Public Storefront Published Query**: `GET /api/public/stores/demo-furniture/products?page=1&pageSize=20`.
- **Metrics Collected**:
  - Sample size: 100 iterations per scenario.
  - $p50$ (median latency), $p90$, and $p95$ latency in milliseconds.
  - Success threshold: $p95 < 500\text{ ms}$.

---

### Phase 3: Deployment Configurations

#### 1. Backend: Railway Deployment
- **Port Handling**: Express binds to `process.env.PORT || 4000`.
- **Build & Start Pipeline**:
  - Build command: `npm run build --workspace @aroma/shared && npm run build --workspace @aroma/backend`
  - Start command: `node backend/dist/server.js`
- **Environment Variables**:
  - `DATABASE_URL` (Supabase pooled PostgreSQL connection string)
  - `DIRECT_URL` (Supabase direct PostgreSQL connection string for migrations)
  - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`
  - `CORS_ORIGIN` (Production frontend Vercel URL)

#### 2. Frontend: Vercel Deployment
- **Framework Preset**: Next.js App Router (`frontend` root directory).
- **Environment Variables**:
  - `NEXT_PUBLIC_API_URL` (Production Railway API URL)
- **API Client Fallback**: Transparently handles remote API base URL while preserving `/api` prefix normalization.

---

### Phase 4: Comprehensive README Documentation (`README.md`)
The root `README.md` will be updated to serve as the definitive evaluation guide:

1. **System Overview & High-Level Architecture**:
   - Monorepo structure (`frontend`, `backend`, `packages/shared`).
   - Decoupled REST API + Next.js App Router architecture.
2. **7 Pre-Seeded Demo Accounts**:
   | Role | Email | Password | Access Scope |
   |---|---|---|---|
   | **Main Admin** | `admin@aroma.com` | `aroma1234` | Platform governance, status updates, attribution correction, audit log |
   | **Sales Admin** | `sales@aroma.com` | `aroma1234` | Team performance, rep management, lead follow-up reassignment |
   | **Sales Rep A** | `repa@aroma.com` | `aroma1234` | Referral link generation, credited merchant pipeline |
   | **Sales Rep B** | `repb@aroma.com` | `aroma1234` | Referral link generation, assigned follow-up pipeline |
   | **Merchant Owner A** | `merchant.a@aroma.com` | `aroma1234` | Full store control (Demo Furniture): catalog, imports, theme, billing |
   | **Merchant Owner B** | `merchant.b@aroma.com` | `aroma1234` | Full store control (Aroma Roasters): independent tenant catalogue |
   | **Staff Member** | `staff@aroma.com` | `aroma1234` | Store operations: catalogue & imports (Billing & Theme restricted) |

3. **Deterministic Import Fixtures Table**:
   | File | Total Rows | Created | Updated | Unchanged | Rejected | Key Invariant Tested |
   |---|---|---|---|---|---|---|
   | `1050-products.csv` (1st run) | 1,050 | 1,044 | 0 | 0 | 6 | In-file duplicate SKU detection + validation rejection |
   | `1050-products.csv` (2nd run) | 1,050 | 0 | 0 | 1,044 | 6 | Full import idempotency; zero duplicate rows inserted |
   | `2-row-update.xlsx` | 2 | 1 | 1 | 0 | 0 | Multi-format Excel engine; price/stock update vs create |

4. **Integration Test Suite Breakdown (55/55 Passing)**:
   - `staff.test.ts` (9 tests): Invites, tokens, permissions, owner protection.
   - `catalogue.test.ts` (9 tests): SKU normalization, category hierarchy, uniqueness constraints.
   - `storefront.test.ts` (7 tests): Published-only projection, zero-price/zero-stock hiding.
   - `imports.test.ts` (7 tests): Deterministic row count verification, rejection reports.
   - `sales.test.ts` (8 tests): Referral attribution immutability, audit logging.
   - `theme.test.ts` (8 tests): Draft vs. published boundary, version promotion.
   - `day4.test.ts` (7 tests): 7 payment event transitions, duplicate event idempotency guard.

5. **Payment Event Simulator Guide**:
   - Step-by-step instructions for testing the 7 lifecycle scenarios directly in the `/app/billing` UI.

---

## 3. Step-by-Step Implementation Sequence

1. **Step 5.1**: Create `backend/scripts/seed-4500.ts` and populate 4,500 products for `Demo Furniture`.
2. **Step 5.2**: Create `backend/scripts/benchmark.ts`, execute 100 queries per scenario, and output the $p50$/$p95$ metrics table.
3. **Step 5.3**: Add Railway (`railway.json`, `Procfile`) and Vercel configuration files.
4. **Step 5.4**: Overhaul root `README.md` with complete documentation, architecture diagrams, and benchmark results.
5. **Step 5.5**: Run full test verification across all 7 test suites (55/55) to guarantee pristine state.
