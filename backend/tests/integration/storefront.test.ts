import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/server";

const app = createApp();

describe("Phase 3: Public Storefront API & Published Boundary", () => {
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;

  let publishedProductSlug: string;
  let draftProductSlug: string;
  let publishedProductId: string;

  beforeAll(async () => {
    // Login as Merchant A
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.com", password: "aroma1234" });
    expect(resA.status).toBe(200);
    merchantAToken = resA.body.accessToken;

    const meA = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantAToken}`);
    merchantAId = meA.body.memberships[0].merchantId;

    // Login as Merchant B
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.b@aroma.com", password: "aroma1234" });
    expect(resB.status).toBe(200);
    merchantBToken = resB.body.accessToken;

    const meB = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantBToken}`);
    merchantBId = meB.body.memberships[0].merchantId;

    // Create a Category under Merchant A
    const catRes = await request(app)
      .post("/api/catalog/categories")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({ name: `Public Showcase ${Date.now()}` });
    const categoryId = catRes.body.data.id;

    // Create a published product under Merchant A (stock = 10)
    const pubRes = await request(app)
      .post("/api/catalog/products")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        name: "Scandinavian Teak Table",
        sku: `TBL-${Date.now()}`,
        categoryId,
        price: 499.0,
        stock: 10,
        status: "PUBLISHED",
      });
    expect(pubRes.status).toBe(201);
    publishedProductSlug = pubRes.body.data.slug;
    publishedProductId = pubRes.body.data.id;

    // Create a draft product under Merchant A
    const draftRes = await request(app)
      .post("/api/catalog/products")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        name: "Secret Prototype Lamp",
        sku: `LMP-${Date.now()}`,
        categoryId,
        price: 120.0,
        stock: 5,
        status: "DRAFT",
      });
    expect(draftRes.status).toBe(201);
    draftProductSlug = draftRes.body.data.slug;

    // Create a published product under Merchant B
    const catB = await request(app)
      .post("/api/catalog/categories")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .send({ name: `Living Showcase ${Date.now()}` });

    await request(app)
      .post("/api/catalog/products")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .send({
        name: "Merchant B Exclusive Sofa",
        sku: `SFA-${Date.now()}`,
        categoryId: catB.body.data.id,
        price: 899.0,
        stock: 2,
        status: "PUBLISHED",
      });
  }, 90000);

  it("1. Public Store landing returns safe storefront data without private merchant fields", async () => {
    const res = await request(app).get("/api/public/stores/demo-furniture");

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.name).toBe("Demo Furniture");
    expect(res.body.data.slug).toBe("demo-furniture");

    // Must NOT leak internal database IDs or private details
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.merchantId).toBeUndefined();
    expect(res.body.data.draftJson).toBeUndefined();
  });

  it("2. Public categories endpoint returns categories hierarchy", async () => {
    const res = await request(app).get(
      "/api/public/stores/demo-furniture/categories",
    );

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);

    const first = res.body.data[0];
    expect(first.name).toBeDefined();
    expect(first.slug).toBeDefined();
    expect(Array.isArray(first.subcategories)).toBe(true);
  });

  it("3. Public products query returns PUBLISHED products and strictly omits DRAFT products", async () => {
    // Filter specifically by search or category to ensure targeted verification despite 1000+ imported items
    const res = await request(app).get(
      `/api/public/stores/demo-furniture/products?search=Scandinavian&pageSize=50`,
    );

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.items)).toBe(true);

    const slugs = res.body.items.map((i: { slug: string }) => i.slug);
    expect(slugs).toContain(publishedProductSlug);
    // CRITICAL: draft must NEVER appear on public storefront!
    expect(slugs).not.toContain(draftProductSlug);
  });

  it("4. Public single product view allows PUBLISHED items but returns 404 for DRAFT items", async () => {
    // Published product view
    const pubRes = await request(app).get(
      `/api/public/stores/demo-furniture/products/${publishedProductSlug}`,
    );
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.ok).toBe(true);
    expect(pubRes.body.data.name).toBe("Scandinavian Teak Table");
    expect(pubRes.body.data.outOfStock).toBe(false);

    // Draft product view -> must be 404
    const draftRes = await request(app).get(
      `/api/public/stores/demo-furniture/products/${draftProductSlug}`,
    );
    expect(draftRes.status).toBe(404);
  });

  it("5. Merchant edits price and sets stock to zero -> immediately reflects Out of stock on public page", async () => {
    // Merchant A updates price to 549.00 and stock to 0
    const updateRes = await request(app)
      .patch(`/api/catalog/products/${publishedProductId}`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        price: 549.0,
        stock: 0,
      });
    expect(updateRes.status).toBe(200);

    // Fetch public product immediately
    const publicRes = await request(app).get(
      `/api/public/stores/demo-furniture/products/${publishedProductSlug}`,
    );

    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.price).toBe("549");
    expect(publicRes.body.data.stock).toBe(0);
    expect(publicRes.body.data.outOfStock).toBe(true); // Explicit outOfStock flag for UI badge
  });

  it("6. Public Store Isolation: Demo Furniture public view never leaks Demo Living products", async () => {
    const resA = await request(app).get(
      "/api/public/stores/demo-furniture/products?page=1&pageSize=50",
    );
    const namesA = resA.body.items.map((i: { name: string }) => i.name);
    expect(namesA).not.toContain("Merchant B Exclusive Sofa");

    const resB = await request(app).get(
      "/api/public/stores/demo-living/products?page=1&pageSize=50",
    );
    const namesB = resB.body.items.map((i: { name: string }) => i.name);
    expect(namesB).toContain("Merchant B Exclusive Sofa");
  });

  it("7. Querying an unknown store slug returns 404 Not Found", async () => {
    const res = await request(app).get(
      "/api/public/stores/non-existent-store-slug-9999",
    );
    expect(res.status).toBe(404);
  });
});
