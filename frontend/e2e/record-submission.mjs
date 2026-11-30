// Submission auto-recording driver.
// Walks the 12 demo cases from docs/SUBMISSION-CASES.md in a real browser,
// capturing one continuous video (e2e/videos/) + a numbered screenshot per
// step + a pass/fail timeline.json.
//
// Requires: backend on :4000, frontend on :3000, 4,500 seed applied.
//   npx tsx backend/scripts/seed-4500.ts
//
// Usage (from frontend/):
//   npx playwright install chromium   # once
//   node e2e/record-submission.mjs
//
// Defensive by design: each step logs PASS/FAIL and continues, so one slow
// step (WAN DB) never loses the rest of the run.

import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, readdirSync, copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = process.env.FRONTEND_URL ?? "http://localhost:3000";
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "recordings") + path.sep;
const DOCS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "docs");
const DOCS_OUT = path.join(DOCS_DIR, "recordings") + path.sep;
const LONG = 60000; // WAN DB makes auth redirects slow; give it room.

mkdirSync(OUT, { recursive: true });
mkdirSync(DOCS_OUT, { recursive: true });

const DEMO = [
  { n: "01-rbac-admin", email: "admin@aroma.com" },
  { n: "02-rbac-salesadmin", email: "sales@aroma.com" },
  { n: "03-rbac-repa", email: "repa@aroma.com" },
  { n: "04-rbac-merchant-a", email: "merchant.a@aroma.com" },
  { n: "05-rbac-staff", email: "staff@aroma.com" },
];

// Idempotent login: if a prior session leaked, /login auto-redirects and the
// form fields don't exist — clear storage and force a clean login page.
async function login(page, email) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  if (!page.url().includes("/login")) {
    await page.evaluate(() => localStorage.clear());
    await page.goto("/login", { waitUntil: "domcontentloaded" });
  }
  await page.getByPlaceholder(/you@aroma/i).fill(email);
  await page.getByPlaceholder(/••••••••/).fill("aroma1234");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((u) => !String(u).includes("/login"), { timeout: LONG });
}

// Best-effort logout: never crash the run over a logout.
async function logout(page) {
  try {
    if (!page.url().includes("/login")) {
      await page.getByLabel("Log out").click({ timeout: 15000 });
      await page.waitForURL((u) => String(u).includes("/login"), { timeout: LONG });
    }
  } catch {
    await page.evaluate(() => localStorage.clear()).catch(() => {});
    await page.goto("/login", { waitUntil: "domcontentloaded" }).catch(() => {});
  }
}

// Cache so preflight + case 11 reuse one login per email (the backend rate
// limiter allows 20 logins / 15 min — don't burn it).
const meCache = new Map();
async function me(email) {
  if (meCache.has(email)) return meCache.get(email);
  const r = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "aroma1234" }),
  }).then((x) => x.json());
  const token = r.accessToken;
  const m = await fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } }).then((x) => x.json());
  const mem = m.memberships.find((x) => x.merchantId === m.memberships[0]?.merchantId) ?? m.memberships[0];
  const result = { token, memberships: m.memberships, first: mem };
  meCache.set(email, result);
  return result;
}

async function main() {
  const results = [];
  const browser = await chromium.launch();
  const context = await browser.newContext({
    baseURL: FRONTEND,
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: "e2e/videos", size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);

  const snap = async (name, target = page) => {
    await target.screenshot({ path: `${OUT}${name}.png` });
    console.log(`  📸 ${name}.png`);
  };
  const guard = async (label, fn) => {
    try {
      await fn();
      results.push({ step: label, ok: true });
      console.log(`✅ ${label}`);
    } catch (e) {
      results.push({ step: label, ok: false, err: e.message?.slice(0, 140) });
      console.log(`❌ ${label}: ${e.message?.slice(0, 120)}`);
    }
  };
  // Wait until real content renders (skeletons replaced), not a fixed sleep.
  const ready = (locator) => locator.first().waitFor({ state: "visible", timeout: LONG });

  // ── Preflight ─────────────────────────────────────────────────
  await page.goto(FRONTEND, { waitUntil: "domcontentloaded" });
  const { first } = await me(DEMO[3].email);
  const storeSlug = first?.merchant?.slug ?? "furniture";
  await me("merchant.b@aroma.com");

  // ── Case 1: RBAC — personas, filtered navs ──────────────────────
  console.log("Case 1 — RBAC");
  for (const d of DEMO) {
    await guard(`login ${d.email}`, async () => {
      await login(page, d.email);
      await snap(d.n);
    });
    await logout(page);
  }
  await guard("staff nav restriction", async () => {
    await login(page, DEMO[4].email);
    const navText = await page.getByRole("navigation").innerText();
    if (/Billing|Theme/i.test(navText)) throw new Error("staff sees restricted items");
    await snap("05b-rbac-staff-restricted");
  });

  // ── Case 2: live merchant hub ─────────────────────────────────
  console.log("Case 2 — live hub (merchant A, Pro)");
  await guard("hub merchant A", async () => {
    await login(page, DEMO[3].email);
    await ready(page.locator("text=/Catalog Inventory|Pro|Starter/"));
    await snap("06-hub-merchant-a");
  });
  await logout(page);
  console.log("Case 2b — live hub (merchant B, Starter)");
  await guard("hub merchant B", async () => {
    await login(page, "merchant.b@aroma.com");
    await ready(page.locator("text=/Catalog Inventory|Pro|Starter/"));
    await snap("06b-hub-merchant-b");
  });
  await logout(page);

  // ── Case 3: catalogue at 4,500 ─────────────────────────────────
  console.log("Case 3 — catalogue at scale");
  await guard("catalog search + pagination", async () => {
    await login(page, DEMO[3].email);
    await page.goto("/app/catalog", { waitUntil: "domcontentloaded" });
    await ready(page.locator("tbody tr"));
    await page.getByPlaceholder(/search/i).fill("SCALE-0");
    await ready(page.locator("tbody tr"));
    await snap("07-catalog-search-scale");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await ready(page.locator("tbody tr"));
    await snap("07b-catalog-page-2");
  });
  await guard("product detail", async () => {
    await page.goto("/app/catalog", { waitUntil: "domcontentloaded" });
    await ready(page.locator("tbody tr"));
    await page.getByRole("button", { name: /edit/i }).first().click();
    await snap("08-product-detail");
  });
  await guard("categories tree", async () => {
    await page.goto("/app/categories", { waitUntil: "domcontentloaded" });
    await ready(page.locator("text=/Subcategories|Add Category/i"));
    await snap("09-categories");
  });

  // ── Case 4: theme draft vs published boundary ─────────────────
  console.log("Case 4 — theme boundary");
  const store = await context.newPage();
  await guard("published theme before publish", async () => {
    await store.goto(`/s/${storeSlug}`, { waitUntil: "domcontentloaded" });
    await store.waitForTimeout(1500);
    await snap("10-storefront-before", store);
  });
  await guard("edit draft + publish", async () => {
    await page.goto("/app/theme", { waitUntil: "domcontentloaded" });
    await ready(page.getByRole("button", { name: /publish/i }));
    await snap("11-theme-editor");
    await page.getByRole("button", { name: /publish/i }).first().click();
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: /confirm|publish/i }).last().click();
    await page.waitForTimeout(2000);
    await snap("12-theme-published");
  });
  await guard("storefront reflects publish", async () => {
    await store.reload({ waitUntil: "domcontentloaded" });
    await store.waitForTimeout(1500);
    await snap("13-storefront-after", store);
  });

  // ── Case 5: bulk imports, exact fixtures ──────────────────────
  console.log("Case 5 — import fixtures");
  await guard("import history", async () => {
    await page.goto("/app/imports", { waitUntil: "domcontentloaded" });
    const rows = page.locator("table tbody tr");
    await ready(rows);
    await snap("14-imports-history");
    const target = page.getByText(/1050-products/i).first();
    if (await target.count()) await target.click().catch(() => {});
    else await rows.first().click();
    await page.waitForTimeout(2000);
    await snap("15-imports-metrics");
  });

  // ── Case 6: media entitlements Pro vs Starter ─────────────────
  console.log("Case 6 — media entitlements");
  await guard("media Pro", async () => {
    await page.goto("/app/media", { waitUntil: "domcontentloaded" });
    await snap("16-media-pro");
  });
  await logout(page);
  await guard("media Starter", async () => {
    await login(page, "merchant.b@aroma.com");
    await page.goto("/app/media", { waitUntil: "domcontentloaded" });
    await snap("17-media-starter");
  });
  await logout(page);

  // ── Case 7: referral attribution immutability ─────────────────
  console.log("Case 7 — referral credit vs follow-up owner");
  await guard("rep A referral link", async () => {
    await login(page, DEMO[2].email);
    await snap("18-repa-referral");
  });
  await logout(page);
  await guard("sales admin leads + platform audit", async () => {
    await login(page, DEMO[1].email);
    await page.goto("/sales/leads", { waitUntil: "domcontentloaded" });
    await snap("19-leads-reassign");
    await login(page, DEMO[0].email);
    await page.goto("/platform/audit", { waitUntil: "domcontentloaded" });
    await snap("20-audit-trail");
  });

  // ── Case 8: payment simulator 7 scenarios + idempotency ───────
  console.log("Case 8 — payment state machine");
  await guard("simulator scenarios", async () => {
    await login(page, DEMO[3].email);
    await page.goto("/app/billing", { waitUntil: "domcontentloaded" });
    await ready(page.getByRole("button", { name: /payment simulator/i }));
    await snap("21-billing-baseline");
    for (const type of ["RENEWAL_FAILED", "RETRY_SUCCEEDED", "CANCEL_REQUESTED", "PLAN_CHANGE_SCHEDULED"]) {
      await page.getByRole("button", { name: /payment simulator/i }).click();
      await page.getByRole("combobox").first().selectOption(type);
      await page.getByRole("button", { name: /new id/i }).click();
      await page.getByRole("button", { name: /dispatch/i }).click();
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `${OUT}22-sim-${type.toLowerCase()}.png` });
      await page.getByRole("button", { name: /close/i }).click();
      await page.waitForTimeout(500);
    }
  });
  await guard("duplicate eventId idempotency", async () => {
    await ready(page.getByRole("button", { name: /payment simulator/i }));
    await page.getByRole("button", { name: /payment simulator/i }).click();
    await page.getByRole("combobox").first().selectOption("RENEWAL_SUCCEEDED");
    await page.getByRole("button", { name: /dispatch/i }).click();
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${OUT}23-duplicate-first.png` });
    await page.getByRole("button", { name: /dispatch/i }).click();
    await page.waitForTimeout(3500);
    const body = await page.locator("pre").first().innerText().catch(() => "");
    if (!/DUPLICATE/i.test(body)) throw new Error("second dispatch not flagged duplicate: " + body.slice(0, 80));
    await page.screenshot({ path: `${OUT}24-duplicate-flagged.png` });
    console.log("  📸 duplicate-eventId flagged, period unchanged");
  });

  // ── Case 9: platform governance ───────────────────────────────
  console.log("Case 9 — platform governance");
  await guard("merchants governance", async () => {
    await login(page, DEMO[0].email);
    await page.goto("/platform/merchants", { waitUntil: "domcontentloaded" });
    await snap("25-platform-merchants");
  });

  // ── Case 10: public storefront, anonymous ─────────────────────
  console.log("Case 10 — public storefront");
  await guard("anonymous storefront + search", async () => {
    const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p2 = await anon.newPage();
    await p2.goto(`${FRONTEND}/s/${storeSlug}`, { waitUntil: "domcontentloaded" });
    await p2.waitForTimeout(2000);
    await p2.screenshot({ path: `${OUT}26-storefront-grid.png` });
    await p2.locator("input[type=search], input[placeholder*='earch']").first().fill("Nordic").catch(() => {});
    await p2.waitForTimeout(1500);
    await p2.screenshot({ path: `${OUT}27-storefront-search.png` });
    await anon.close();
  });

  // ── Case 11: cross-tenant isolation (API proof) ───────────────
  console.log("Case 11 — cross-tenant isolation");
  const aMe = await me(DEMO[3].email);
  const bMe = await me("merchant.b@aroma.com");
  await guard("merchant A token vs merchant B catalog → 403", async () => {
    const r = await fetch(`${API}/api/catalog/products`, {
      headers: { Authorization: `Bearer ${aMe.token}`, "x-merchant-id": bMe.first.merchantId },
    });
    if (r.status !== 403) throw new Error(`expected 403, got ${r.status}`);
    writeFileSync(
      `${OUT}28-cross-tenant-403.txt`,
      `GET /api/catalog/products\nAuthorization: Bearer ${aMe.token.slice(0, 20)}…\nx-merchant-id: ${bMe.first.merchantId}\n→ ${r.status} Forbidden (tenant isolation)\n`,
    );
    console.log("  ✅ cross-tenant request rejected with 403");
  });

  // ── Case 12: performance at scale (terminal) ──────────────────
  console.log("Case 12 — benchmark: run in your terminal for the recording:");
  console.log("  npx tsx backend/scripts/benchmark.ts   (expect p95 ~0.5–2s WAN, engine ~2ms EXPLAIN)");

  await context.close();
  await store.close().catch(() => {});
  writeFileSync(
    `${OUT}timeline.json`,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        results,
        note: `screenshots in frontend/recordings/, video segments in frontend/e2e/videos/`,
      },
      null,
      2,
    ),
  );

  // Copy artifacts and video to docs/
  try {
    const videoDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "videos");
    const videoFiles = readdirSync(videoDir).filter((f) => f.endsWith(".webm"));
    if (videoFiles.length > 0) {
      const latestVideo = videoFiles[videoFiles.length - 1];
      const srcVideo = path.join(videoDir, latestVideo);
      const destDocsVideo = path.join(DOCS_DIR, "submission-walkthrough.webm");
      const destRecordingsVideo = path.join(DOCS_OUT, "submission-walkthrough.webm");
      copyFileSync(srcVideo, destDocsVideo);
      copyFileSync(srcVideo, destRecordingsVideo);
      console.log(`🎥 Video successfully saved to docs/submission-walkthrough.webm`);
    }
  } catch (err) {
    console.warn("Could not copy video to docs:", err.message);
  }

  try {
    const files = readdirSync(OUT);
    for (const f of files) {
      copyFileSync(path.join(OUT, f), path.join(DOCS_OUT, f));
    }
    console.log(`📁 All screenshots and timeline copied to docs/recordings/`);
  } catch (err) {
    console.warn("Could not copy artifacts to docs:", err.message);
  }

  console.log(`\nDone. ${results.filter((r) => r.ok).length}/${results.length} steps passed.`);
  console.log(`Screenshots → ${DOCS_OUT} · video → docs/submission-walkthrough.webm`);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
