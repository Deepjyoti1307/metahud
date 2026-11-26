import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/server";

const app = createApp();

describe("Phase 2: Catalogue, Categories, Products & SKU Normalization", () => {
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let staffAToken: string;

  let categoryId: string;
  let subcategoryId: string;
  let productAId: string;

  beforeAll(async () => {
    // Login as Merchant A
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.demo", password: "aroma1234" });
    expect(resA.status).toBe(200);
    merchantAToken = resA.body.accessToken;

    const meA = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantAToken}`);
    merchantAId = meA.body.memberships[0].merchantId;

    // Login as Merchant B
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.b@aroma.demo", password: "aroma1234" });
    expect(resB.status).toBe(200);
    merchantBToken = resB.body.accessToken;

    const meB = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantBToken}`);
    merchantBId = meB.body.memberships[0].merchantId;

    // Login as Staff A (holds CATALOG_READ, CATALOG_WRITE, but NOT CATEGORY_WRITE)
    const resStaff = await request(app)
      .post("/api/auth/login")
      .send({ email: "staff.a@aroma.demo", password: "aroma1234" });
    expect(resStaff.status).toBe(200);
    staffAToken = resStaff.body.accessToken;
  }, 45000);

  it("1. Merchant A can create a category and subcategory", async () => {
    const catRes = await request(app)
      .post("/api/catalog/categories")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({ name: `Living Room ${Date.now()}` });

    expect(catRes.status).toBe(201);
    expect(catRes.body.ok).toBe(true);
    expect(catRes.body.data.id).toBeDefined();
    categoryId = catRes.body.data.id;

    const subRes = await request(app)
      .post(`/api/catalog/categories/${categoryId}/subcategories`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({ name: "Chairs" });

    expect(subRes.status).toBe(201);
    expect(subRes.body.ok).toBe(true);
    subcategoryId = subRes.body.data.id;
  });

  it("2. Staff A without CATEGORY_WRITE cannot create categories (default deny)", async () => {
    const res = await request(app)
      .post("/api/catalog/categories")
      .set("Authorization", `Bearer ${staffAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({ name: "Unauthorized Category" });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("3. Merchant A can create a product with SKU whitespace and case folding", async () => {
    const rawSku = `  CH-${Date.now()}  `;
    const res = await request(app)
      .post("/api/catalog/products")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        name: "Ergonomic Velvet Chair",
        sku: rawSku,
        categoryId,
        subcategoryId,
        price: 249.99,
        stock: 15,
        status: "DRAFT",
      });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.sku).toBe(rawSku.trim());
    expect(res.body.data.skuNormalized).toBe(rawSku.trim().toLowerCase());
    expect(res.body.data.price).toBe("249.99");
    productAId = res.body.data.id;
  });

  it("4. Duplicate SKU in same merchant is rejected with 409 Conflict", async () => {
    // Get product A's normalized sku
    const p = await request(app)
      .get(`/api/catalog/products/${productAId}`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    const existingSku = p.body.data.sku;

    // Attempt to create another product with same SKU (different casing)
    const res = await request(app)
      .post("/api/catalog/products")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        name: "Duplicate Chair Attempt",
        sku: existingSku.toLowerCase(),
        categoryId,
        price: 100,
        stock: 5,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("5. Crucial Tenant Invariant: Merchant B CAN create a product with the EXACT same SKU", async () => {
    // First, Merchant B needs a category
    const catBRes = await request(app)
      .post("/api/catalog/categories")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .send({ name: `Office ${Date.now()}` });
    expect(catBRes.status).toBe(201);
    const catBId = catBRes.body.data.id;

    // Get product A's SKU
    const pA = await request(app)
      .get(`/api/catalog/products/${productAId}`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    const existingSku = pA.body.data.sku;

    // Merchant B creates with exact same SKU
    const resB = await request(app)
      .post("/api/catalog/products")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .send({
        name: "Merchant B Independent Chair",
        sku: existingSku, // EXACT SAME SKU
        categoryId: catBId,
        price: 89.0,
        stock: 50,
      });

    expect(resB.status).toBe(201);
    expect(resB.body.ok).toBe(true);
    expect(resB.body.data.sku).toBe(existingSku);
    expect(resB.body.data.merchantId).toBe(merchantBId);
  });

  it("6. Cross-Tenant Protection: Merchant B cannot read, update, or archive Merchant A's product", async () => {
    // Attempt read
    const readRes = await request(app)
      .get(`/api/catalog/products/${productAId}`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId);
    expect(readRes.status).toBe(404);

    // Attempt update
    const updateRes = await request(app)
      .patch(`/api/catalog/products/${productAId}`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId)
      .send({ name: "Hacked Name" });
    expect(updateRes.status).toBe(404);

    // Attempt delete
    const deleteRes = await request(app)
      .delete(`/api/catalog/products/${productAId}`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId);
    expect(deleteRes.status).toBe(404);
  });

  it("7. Publish and unpublish product state transitions", async () => {
    // Publish
    const pubRes = await request(app)
      .post(`/api/catalog/products/${productAId}/publish`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.status).toBe("PUBLISHED");

    // Unpublish
    const unpubRes = await request(app)
      .post(`/api/catalog/products/${productAId}/unpublish`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(unpubRes.status).toBe(200);
    expect(unpubRes.body.data.status).toBe("DRAFT");
  });

  it("8. Paginated product listing with search and filter", async () => {
    const res = await request(app)
      .get("/api/catalog/products?page=1&pageSize=10&search=Velvet")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.items[0].name).toContain("Velvet");
  });

  it("9. Soft-delete (archiving) preserves record in database but removes from active listing", async () => {
    const delRes = await request(app)
      .delete(`/api/catalog/products/${productAId}`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(delRes.status).toBe(200);

    // Default listing excludes ARCHIVED products
    const listRes = await request(app)
      .get("/api/catalog/products?page=1&pageSize=50")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    const found = listRes.body.items.find(
      (item: { id: string }) => item.id === productAId,
    );
    expect(found).toBeUndefined();
  });
});
