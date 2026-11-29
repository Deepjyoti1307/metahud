import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/server";
import { prisma } from "../../src/lib/prisma";

const app = createApp();

describe("Day 4: Theme Engine (Draft vs. Published Boundary)", () => {
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let staffAToken: string;

  beforeAll(async () => {
    // 1. Login as Merchant A (Client Admin)
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.com", password: "aroma1234" });
    expect(resA.status).toBe(200);
    merchantAToken = resA.body.accessToken;

    const meA = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantAToken}`);
    merchantAId = meA.body.memberships[0].merchantId;

    // 2. Login as Merchant B (Client Admin)
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.b@aroma.com", password: "aroma1234" });
    expect(resB.status).toBe(200);
    merchantBToken = resB.body.accessToken;

    const meB = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantBToken}`);
    merchantBId = meB.body.memberships[0].merchantId;

    // 3. Login as Staff A (Client Staff under Merchant A, no THEME_MANAGE)
    const resStaff = await request(app)
      .post("/api/auth/login")
      .send({ email: "staff@aroma.com", password: "aroma1234" });
    expect(resStaff.status).toBe(200);
    staffAToken = resStaff.body.accessToken;

    // Reset Merchant A's theme in DB to fresh clean state
    await prisma.theme.deleteMany({
      where: { merchantId: merchantAId },
    });
  }, 90000);

  it("1. Merchant A loads theme draft, initializes with defaults if missing", async () => {
    const res = await request(app)
      .get("/api/theme/draft")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.draft).toBeDefined();
    expect(res.body.data.draft.primaryColor).toBe("#4D2F87");
    expect(res.body.data.published).toBeNull();
    expect(res.body.data.version).toBe(0);
  });

  it("2. Saving draft updates draftJson ONLY, leaving publishedJson and public storefront untouched", async () => {
    const updatedDraft = {
      primaryColor: "#064E3B",
      accentColor: "#34D399",
      fontFamily: "serif",
      bannerText: "Exclusive Luxury Living",
      announcement: "Spring Sale 50% Off",
      gridColumns: 3,
      density: "compact",
    };

    // Save draft
    const res = await request(app)
      .put("/api/theme/draft")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send(updatedDraft);

    expect(res.status).toBe(200);
    expect(res.body.data.draft.primaryColor).toBe("#064E3B");
    expect(res.body.data.draft.bannerText).toBe("Exclusive Luxury Living");
    // CRUCIAL INVARIANT: published must still be null!
    expect(res.body.data.published).toBeNull();

    // Verify public storefront STILL has no published theme
    const pubRes = await request(app).get("/api/public/stores/demo-furniture");
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.theme).toBeNull();
  });

  it("3. Validation: Invalid hex color format returns 400 Bad Request", async () => {
    const invalidDraft = {
      primaryColor: "not-a-color",
      accentColor: "#34D399",
      fontFamily: "serif",
    };

    const res = await request(app)
      .put("/api/theme/draft")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send(invalidDraft);

    expect(res.status).toBe(400);
  });

  it("4. Publishing theme promotes draftJson -> publishedJson, increments version & sets timestamp", async () => {
    const res = await request(app)
      .post("/api/theme/publish")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.version).toBe(1);
    expect(res.body.data.publishedAt).toBeTruthy();
    expect(res.body.data.published).toBeDefined();
    expect(res.body.data.published.primaryColor).toBe("#064E3B");
    expect(res.body.data.published.bannerText).toBe("Exclusive Luxury Living");
    expect(res.body.data.published.announcement).toBe("Spring Sale 50% Off");
  });

  it("5. After publish, public storefront immediately reflects the published theme", async () => {
    const pubRes = await request(app).get("/api/public/stores/demo-furniture");
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.theme).toBeDefined();
    expect(pubRes.body.data.theme.primaryColor).toBe("#064E3B");
    expect(pubRes.body.data.theme.bannerText).toBe("Exclusive Luxury Living");
    expect(pubRes.body.data.theme.announcement).toBe("Spring Sale 50% Off");
  });

  it("6. Modifying draft after publish does NOT change public storefront until re-published", async () => {
    // Modify draft to Summer Collection
    const summerDraft = {
      primaryColor: "#312E81",
      accentColor: "#818CF8",
      fontFamily: "mono",
      bannerText: "Summer Minimalist Collection",
      announcement: "Summer Clearance",
      gridColumns: 4,
      density: "comfortable",
    };

    await request(app)
      .put("/api/theme/draft")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send(summerDraft);

    // Public storefront must STILL return the old published theme (#064E3B)!
    const pubRes = await request(app).get("/api/public/stores/demo-furniture");
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.theme.primaryColor).toBe("#064E3B");
    expect(pubRes.body.data.theme.bannerText).toBe("Exclusive Luxury Living");

    // Re-publish
    const rePublish = await request(app)
      .post("/api/theme/publish")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(rePublish.status).toBe(200);
    expect(rePublish.body.data.version).toBe(2);

    // Now public storefront reflects Summer Collection
    const pubRes2 = await request(app).get("/api/public/stores/demo-furniture");
    expect(pubRes2.status).toBe(200);
    expect(pubRes2.body.data.theme.primaryColor).toBe("#312E81");
    expect(pubRes2.body.data.theme.bannerText).toBe("Summer Minimalist Collection");
  });

  it("7. Cross-tenant isolation: Merchant B cannot access or publish Merchant A's theme", async () => {
    const res = await request(app)
      .get("/api/theme/draft")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantAId); // Attempting to act on Merchant A

    expect(res.status).toBe(403);
  });

  it("8. Role gating: Staff without THEME_MANAGE cannot modify or publish theme", async () => {
    const res = await request(app)
      .post("/api/theme/publish")
      .set("Authorization", `Bearer ${staffAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(403);
  });
});
