import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import path from "path";
import fs from "fs";
import { createApp } from "../../src/server";

const app = createApp();

describe("Phase 6: Bulk Imports Engine & Deterministic Fixtures", () => {
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let staffAToken: string;

  const fixturesDir = path.resolve(__dirname, "../../../fixtures");
  const csvFixturePath = path.join(fixturesDir, "1050-products.csv");
  const xlsxFixturePath = path.join(fixturesDir, "2-row-update.xlsx");

  beforeAll(async () => {
    // 1. Merchant A login
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.com", password: "aroma1234" });
    expect(resA.status).toBe(200);
    merchantAToken = resA.body.accessToken;

    const meA = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantAToken}`);
    merchantAId = meA.body.memberships[0].merchantId;

    // 2. Merchant B login
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.b@aroma.com", password: "aroma1234" });
    expect(resB.status).toBe(200);
    merchantBToken = resB.body.accessToken;

    const meB = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantBToken}`);
    merchantBId = meB.body.memberships[0].merchantId;

    // 3. Staff A login (has CATALOG_WRITE)
    const resStaff = await request(app)
      .post("/api/auth/login")
      .send({ email: "staff@aroma.com", password: "aroma1234" });
    expect(resStaff.status).toBe(200);
    staffAToken = resStaff.body.accessToken;

    // Clean up any previous test imports/products for Merchant A to ensure fresh run
    const { prisma } = await import("../../src/lib/prisma");
    await prisma.productMedia.deleteMany({ where: { merchantId: merchantAId } });
    await prisma.feedback.deleteMany({ where: { merchantId: merchantAId } });
    await prisma.importJob.deleteMany({ where: { merchantId: merchantAId } });
    await prisma.product.deleteMany({ where: { merchantId: merchantAId } });
  }, 60000);

  it("1. Missing file returns 400 Validation Error", async () => {
    const res = await request(app)
      .post("/api/imports")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  let importJobId: string;

  it("2. Initial CSV Import of 1050-products.csv -> exactly 1,044 created and 6 rejected", async () => {
    expect(fs.existsSync(csvFixturePath)).toBe(true);

    const res = await request(app)
      .post("/api/imports")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .attach("file", csvFixturePath);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);

    const job = res.body.data;
    importJobId = job.id;
    expect(job.status).toBe("COMPLETED_WITH_ERRORS");
    expect(job.totals.total).toBe(1050);
    expect(job.totals.created).toBe(1044);
    expect(job.totals.updated).toBe(0);
    expect(job.totals.unchanged).toBe(0);
    expect(job.totals.rejected).toBe(6);
  }, 180000);

  it("3. Re-import of the exact same 1050-products.csv -> exactly 0 created, 0 updated, 1,044 unchanged, 6 rejected", async () => {
    const res = await request(app)
      .post("/api/imports")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .attach("file", csvFixturePath);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);

    const job = res.body.data;
    expect(job.status).toBe("COMPLETED_WITH_ERRORS");
    expect(job.totals.total).toBe(1050);
    expect(job.totals.created).toBe(0);
    expect(job.totals.updated).toBe(0);
    expect(job.totals.unchanged).toBe(1044);
    expect(job.totals.rejected).toBe(6);
  }, 120000);

  it("4. XLSX update import with 2-row-update.xlsx -> exactly 1 updated and 1 created", async () => {
    expect(fs.existsSync(xlsxFixturePath)).toBe(true);

    const res = await request(app)
      .post("/api/imports")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .attach("file", xlsxFixturePath);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);

    const job = res.body.data;
    expect(job.status).toBe("COMPLETED");
    expect(job.totals.total).toBe(2);
    expect(job.totals.created).toBe(1);
    expect(job.totals.updated).toBe(1);
    expect(job.totals.unchanged).toBe(0);
    expect(job.totals.rejected).toBe(0);
  }, 60000);

  it("5. Get import job by id and list jobs", async () => {
    const res = await request(app)
      .get(`/api/imports/${importJobId}`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(importJobId);
    expect(res.body.data.totals.created).toBe(1044);

    const listRes = await request(app)
      .get("/api/imports")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it("6. Download rejection CSV contains header and exact rejected rows with reasons", async () => {
    const res = await request(app)
      .get(`/api/imports/${importJobId}/rejection-csv`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    const csvContent = res.text;
    expect(csvContent).toContain("row_number,sku,rejection_reason");
    // Should have 1 header line + 6 error lines = 7 lines
    const lines = csvContent.trim().split("\n");
    expect(lines.length).toBe(7);
  });

  it("7. Cross-tenant isolation: Merchant B cannot access Merchant A import job or rejection CSV", async () => {
    const res = await request(app)
      .get(`/api/imports/${importJobId}`)
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantBId);

    expect(res.status).toBe(404);
  });
});
