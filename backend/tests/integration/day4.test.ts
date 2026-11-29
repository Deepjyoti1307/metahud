import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/server";
import { prisma } from "../../src/lib/prisma";

const app = createApp();

describe("Day 4: Media Entitlements, Customer Feedback & Payment Machine", () => {
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;

  let productAId: string;
  let productBId: string;

  beforeAll(async () => {
    // 1. Login as Merchant A (Demo Furniture, Pro Plan)
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.com", password: "aroma1234" });
    expect(resA.status).toBe(200);
    merchantAToken = resA.body.accessToken;

    const meA = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantAToken}`);
    merchantAId = meA.body.memberships[0].merchantId;

    // 2. Login as Merchant B (Demo Living, Starter Plan - max 2 photos)
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.b@aroma.com", password: "aroma1234" });
    expect(resB.status).toBe(200);
    merchantBToken = resB.body.accessToken;

    const meB = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantBToken}`);
    merchantBId = meB.body.memberships[0].merchantId;

    // Ensure dedicated products exist for testing Day 4
    let storeA = await prisma.store.findUnique({ where: { merchantId: merchantAId } });
    if (!storeA) {
      storeA = await prisma.store.create({
        data: {
          merchantId: merchantAId,
          name: "Demo Furniture",
          slug: "demo-furniture",
        },
      });
    }
    let catA = await prisma.category.findFirst({ where: { merchantId: merchantAId } });
    if (!catA) {
      catA = await prisma.category.create({
        data: {
          merchantId: merchantAId,
          name: "Living Room",
          slug: "living-room",
          sortOrder: 0,
        },
      });
    }

    const productA = await prisma.product.upsert({
      where: {
        merchantId_skuNormalized: {
          merchantId: merchantAId,
          skuNormalized: "sku-day4-pro-chair",
        },
      },
      create: {
        merchantId: merchantAId,
        storeId: storeA.id,
        categoryId: catA.id,
        name: "Day 4 Pro Chair",
        slug: "day-4-pro-chair",
        sku: "SKU-DAY4-PRO-CHAIR",
        skuNormalized: "sku-day4-pro-chair",
        price: 199.99,
        stock: 10,
        status: "PUBLISHED",
      },
      update: { status: "PUBLISHED" },
    });
    productAId = productA.id;

    let storeB = await prisma.store.findUnique({ where: { merchantId: merchantBId } });
    if (!storeB) {
      storeB = await prisma.store.create({
        data: {
          merchantId: merchantBId,
          name: "Demo Living",
          slug: "demo-living",
        },
      });
    }
    let catB = await prisma.category.findFirst({ where: { merchantId: merchantBId } });
    if (!catB) {
      catB = await prisma.category.create({
        data: {
          merchantId: merchantBId,
          name: "Living Room",
          slug: "living-room",
          sortOrder: 0,
        },
      });
    }

    const productB = await prisma.product.upsert({
      where: {
        merchantId_skuNormalized: {
          merchantId: merchantBId,
          skuNormalized: "sku-day4-starter-table",
        },
      },
      create: {
        merchantId: merchantBId,
        storeId: storeB.id,
        categoryId: catB.id,
        name: "Day 4 Starter Table",
        slug: "day-4-starter-table",
        sku: "SKU-DAY4-STARTER-TABLE",
        skuNormalized: "sku-day4-starter-table",
        price: 99.99,
        stock: 5,
        status: "PUBLISHED",
      },
      update: { status: "PUBLISHED" },
    });
    productBId = productB.id;

    // Clean up media for test reproducibility
    await prisma.productMedia.deleteMany({
      where: { productId: { in: [productAId, productBId] } },
    });
  }, 90000);

  // ─────────────────────────────────────────────────────────────
  // 1. Media Upload, Plan Limits & Public Streaming
  // ─────────────────────────────────────────────────────────────

  // Ensure productA exists before each test to prevent parallel test clobbering
  async function ensureProductA() {
    const storeA = await prisma.store.findUnique({ where: { merchantId: merchantAId } });
    const catA = await prisma.category.findFirst({ where: { merchantId: merchantAId } });
    const p = await prisma.product.upsert({
      where: {
        merchantId_skuNormalized: {
          merchantId: merchantAId,
          skuNormalized: "sku-day4-pro-chair",
        },
      },
      create: {
        merchantId: merchantAId,
        storeId: storeA!.id,
        categoryId: catA!.id,
        name: "Day 4 Pro Chair",
        slug: "day-4-pro-chair",
        sku: "SKU-DAY4-PRO-CHAIR",
        skuNormalized: "sku-day4-pro-chair",
        price: 199.99,
        stock: 10,
        status: "PUBLISHED",
      },
      update: { status: "PUBLISHED" },
    });
    productAId = p.id;
    return p;
  }

  it("1. Merchant A (Pro Plan) can upload product media and stream it publicly", async () => {
    await ensureProductA();
    const dummyImageBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );

    const res = await request(app)
      .post(`/api/catalog/products/${productAId}/media`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .attach("file", dummyImageBuffer, "test-chair.png")
      .field("altText", "Minimalist Armchair");

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.storageKey).toBeTruthy();
    expect(res.body.data.url).toContain("/api/media/");

    const storageKey = res.body.data.storageKey;

    // Public streaming test
    const streamRes = await request(app).get(`/api/media/${storageKey}`);
    expect(streamRes.status).toBe(200);
    expect(streamRes.headers["content-type"]).toContain("image");
  });

  it("2. Starter plan enforces 2-photo entitlement limit", async () => {
    const dummyImageBuffer = Buffer.from("dummy image content");

    // Upload 1st photo for Merchant B (Starter) -> OK
    const res1 = await request(app)
      .post(`/api/catalog/products/${productBId}/media`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .attach("file", dummyImageBuffer, "living-1.jpg");
    expect(res1.status).toBe(200);

    // Upload 2nd photo for Merchant B -> OK
    const res2 = await request(app)
      .post(`/api/catalog/products/${productBId}/media`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .attach("file", dummyImageBuffer, "living-2.jpg");
    expect(res2.status).toBe(200);

    // Upload 3rd photo -> MUST FAIL with 403 Forbidden (Limit exceeded)
    const res3 = await request(app)
      .post(`/api/catalog/products/${productBId}/media`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .attach("file", dummyImageBuffer, "living-3.jpg");

    expect(res3.status).toBe(403);
    expect(res3.body.error?.message).toContain("Plan photo limit reached");
  });

  // ─────────────────────────────────────────────────────────────
  // 2. Customer Feedback & Tenant Isolation
  // ─────────────────────────────────────────────────────────────

  it("3. Public customer submits feedback on storefront, appears in merchant inbox only", async () => {
    await ensureProductA();
    // Public submission
    const res = await request(app)
      .post("/api/public/stores/demo-furniture/feedback")
      .send({
        name: "Jane Smith",
        phone: "+1 (555) 345-6789",
        message: "Do you ship this item assembled or flat-packed?",
        productId: productAId,
      });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);

    // Merchant A inbox includes this inquiry
    const inboxA = await request(app)
      .get("/api/feedback")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(inboxA.status).toBe(200);
    const item = inboxA.body.data.find((f: any) => f.name === "Jane Smith");
    expect(item).toBeTruthy();
    expect(item.phone).toBe("+1 (555) 345-6789");

    // Merchant B inbox does NOT leak Merchant A's feedback
    const inboxB = await request(app)
      .get("/api/feedback")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId);

    expect(inboxB.status).toBe(200);
    const leaked = inboxB.body.data.find((f: any) => f.name === "Jane Smith");
    expect(leaked).toBeUndefined();
  });

  // ─────────────────────────────────────────────────────────────
  // 3. Subscriptions & Idempotent Payment State Machine
  // ─────────────────────────────────────────────────────────────

  it("4. Subscription details query returns active plan & resolved entitlements", async () => {
    const res = await request(app)
      .get("/api/billing/subscription")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.body.data.subscription.planName).toBe("Pro");
    expect(res.body.data.entitlements).toContain("BANNER_UPLOAD");
    expect(res.body.data.entitlements).toContain("MULTI_PHOTO");
    expect(res.body.data.limits.photosPerProduct).toBe(10);
  });

  it("5. CRITICAL INVARIANT: Idempotent payment processing rejects duplicate eventId without mutating dates", async () => {
    const eventId = `test_evt_idempotency_${Date.now()}`;

    // 1st dispatch: RENEWAL_SUCCEEDED
    const res1 = await request(app)
      .post("/api/billing/events")
      .send({
        eventId,
        type: "RENEWAL_SUCCEEDED",
        merchantId: merchantAId,
        amount: 49,
      });

    expect(res1.status).toBe(200);
    expect(res1.body.data.duplicate).toBe(false);
    expect(res1.body.data.status).toBe("PROCESSED");
    const firstPeriodEnd = new Date(res1.body.data.currentPeriodEnd).getTime();

    // 2nd dispatch with the EXACT SAME eventId
    const res2 = await request(app)
      .post("/api/billing/events")
      .send({
        eventId,
        type: "RENEWAL_SUCCEEDED",
        merchantId: merchantAId,
        amount: 49,
      });

    expect(res2.status).toBe(200);
    // Crucial: Must be flagged as DUPLICATE
    expect(res2.body.data.duplicate).toBe(true);
    expect(res2.body.data.status).toBe("DUPLICATE");

    // Invariant verification in DB: period end must NOT be advanced a second time!
    const sub = await prisma.subscription.findUnique({ where: { merchantId: merchantAId } });
    expect(new Date(sub!.currentPeriodEnd!).getTime()).toBe(firstPeriodEnd);
  });

  it("6. Payment Machine Scenario: RENEWAL_FAILED sets PAST_DUE and RETRY_SUCCEEDED restores ACTIVE", async () => {
    // 1. Renewal Failed
    const failEventId = `test_evt_fail_${Date.now()}`;
    const failRes = await request(app)
      .post("/api/billing/events")
      .send({
        eventId: failEventId,
        type: "RENEWAL_FAILED",
        merchantId: merchantAId,
      });

    expect(failRes.status).toBe(200);
    expect(failRes.body.data.subscriptionStatus).toBe("PAST_DUE");

    // 2. Retry Succeeded
    const retryEventId = `test_evt_retry_${Date.now()}`;
    const retryRes = await request(app)
      .post("/api/billing/events")
      .send({
        eventId: retryEventId,
        type: "RETRY_SUCCEEDED",
        merchantId: merchantAId,
      });

    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.subscriptionStatus).toBe("ACTIVE");
  });

  it("7. Payment Machine Scenario: CANCEL_REQUESTED sets cancelAtPeriodEnd flag", async () => {
    const cancelRes = await request(app)
      .post("/api/billing/cancel")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.cancelAtPeriodEnd).toBe(true);

    // Reset cancelAtPeriodEnd so merchant A stays active for subsequent runs
    await prisma.subscription.update({
      where: { merchantId: merchantAId },
      data: { cancelAtPeriodEnd: false, status: "ACTIVE" },
    });
  });

  afterAll(async () => {
    await prisma.productMedia.deleteMany({
      where: { merchantId: { in: [merchantAId, merchantBId] } },
    });
  });
});
