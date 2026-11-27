import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/server";
import { prisma } from "../../src/lib/prisma";

const app = createApp();

describe("Phase 7: Sales, Referrals & Platform Admin", () => {
  let salesAdminToken: string;
  let repAToken: string;
  let repBToken: string;
  let adminToken: string;
  let merchantAToken: string;

  let repAUserId: string;
  let repBUserId: string;
  let adminUserId: string;
  let merchantAId: string;
  let merchantBId: string;

  beforeAll(async () => {
    // 1. Login as Sales Admin
    const resSales = await request(app)
      .post("/api/auth/login")
      .send({ email: "sales@aroma.com", password: "aroma1234" });
    expect(resSales.status).toBe(200);
    salesAdminToken = resSales.body.accessToken;

    // 2. Login as Rep A
    const resRepA = await request(app)
      .post("/api/auth/login")
      .send({ email: "repa@aroma.com", password: "aroma1234" });
    expect(resRepA.status).toBe(200);
    repAToken = resRepA.body.accessToken;
    repAUserId = resRepA.body.user.id;

    // 3. Login as Rep B
    const resRepB = await request(app)
      .post("/api/auth/login")
      .send({ email: "repb@aroma.com", password: "aroma1234" });
    expect(resRepB.status).toBe(200);
    repBToken = resRepB.body.accessToken;
    repBUserId = resRepB.body.user.id;

    // 4. Login as Main Admin
    const resAdmin = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@aroma.com", password: "aroma1234" });
    expect(resAdmin.status).toBe(200);
    adminToken = resAdmin.body.accessToken;
    adminUserId = resAdmin.body.user.id;

    // 5. Login as Merchant A
    const resMerchA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.com", password: "aroma1234" });
    expect(resMerchA.status).toBe(200);
    merchantAToken = resMerchA.body.accessToken;

    // Fetch merchant IDs
    const merchA = await prisma.merchant.findFirst({ where: { name: "Demo Furniture" } });
    expect(merchA).toBeTruthy();
    merchantAId = merchA!.id;

    const merchB = await prisma.merchant.findFirst({ where: { name: "Demo Living" } });
    expect(merchB).toBeTruthy();
    merchantBId = merchB!.id;

    // Ensure Demo Furniture is credited to Rep A initially
    await prisma.merchant.update({
      where: { id: merchantAId },
      data: { creditedRepId: repAUserId, followUpOwnerId: repAUserId },
    });
  }, 45000);

  it("1. Sales Admin can view team dashboard with metrics and reps", async () => {
    const res = await request(app)
      .get("/api/sales/dashboard")
      .set("Authorization", `Bearer ${salesAdminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.team).toBeInstanceOf(Array);
    expect(res.body.team.length).toBeGreaterThanOrEqual(2);

    const repAStats = res.body.team.find((r: any) => r.userId === repAUserId);
    expect(repAStats).toBeTruthy();
    expect(repAStats.creditedMerchants).toBeGreaterThanOrEqual(1);
    expect(res.body.totalMerchants).toBeGreaterThanOrEqual(1);
  });

  it("2. RBAC check: Sales Rep cannot access team dashboard (default deny)", async () => {
    const res = await request(app)
      .get("/api/sales/dashboard")
      .set("Authorization", `Bearer ${repAToken}`);

    expect(res.status).toBe(403);
  });

  it("3. Sales Rep can view own referral link and credited merchants", async () => {
    const res = await request(app)
      .get("/api/sales/referrals")
      .set("Authorization", `Bearer ${repAToken}`);

    expect(res.status).toBe(200);
    expect(res.body.referralLink).toContain("/signup?ref=");
    expect(res.body.credited).toBeInstanceOf(Array);
    const furniture = res.body.credited.find((m: any) => m.id === merchantAId);
    expect(furniture).toBeTruthy();
    expect(furniture.name).toBe("Demo Furniture");
  });

  it("4. Leads query: Sales Admin views all leads; Rep views assigned leads", async () => {
    // Sales Admin
    const resAdmin = await request(app)
      .get("/api/sales/leads")
      .set("Authorization", `Bearer ${salesAdminToken}`);
    expect(resAdmin.status).toBe(200);
    expect(resAdmin.body.length).toBeGreaterThanOrEqual(2);

    // Sales Rep A
    const resRep = await request(app)
      .get("/api/sales/leads")
      .set("Authorization", `Bearer ${repAToken}`);
    expect(resRep.status).toBe(200);
    // Rep A should see at least Demo Furniture
    const hasFurn = resRep.body.some((l: any) => l.id === merchantAId);
    expect(hasFurn).toBe(true);
  });

  it("5. Crucial Invariant: Reassigning follow-up owner updates followUpOwnerId but preserves creditedRepId", async () => {
    // Initial state: credited to Rep A, followUp with Rep A
    const before = await prisma.merchant.findUnique({ where: { id: merchantAId } });
    expect(before?.creditedRepId).toBe(repAUserId);

    // Reassign followUpOwnerId to Rep B
    const res = await request(app)
      .patch(`/api/sales/leads/${merchantAId}/assignment`)
      .set("Authorization", `Bearer ${salesAdminToken}`)
      .send({ newOwnerUserId: repBUserId });

    expect(res.status).toBe(200);
    expect(res.body.followUpOwnerId).toBe(repBUserId);
    // CRITICAL: creditedRepId must STILL be Rep A!
    expect(res.body.creditedRepId).toBe(repAUserId);

    // Verify DB
    const after = await prisma.merchant.findUnique({ where: { id: merchantAId } });
    expect(after?.followUpOwnerId).toBe(repBUserId);
    expect(after?.creditedRepId).toBe(repAUserId);

    // Verify FollowUpAssignment log was created
    const assignment = await prisma.followUpAssignment.findFirst({
      where: { merchantId: merchantAId, ownerRepId: repBUserId },
    });
    expect(assignment).toBeTruthy();
    expect(assignment?.previousOwnerRepId).toBe(repAUserId);
  });

  it("6. RBAC check: Sales Rep cannot reassign leads (requires SALES_FOLLOWUP_ASSIGN)", async () => {
    const res = await request(app)
      .patch(`/api/sales/leads/${merchantAId}/assignment`)
      .set("Authorization", `Bearer ${repAToken}`)
      .send({ newOwnerUserId: repAUserId });

    expect(res.status).toBe(403);
  });

  it("7. Platform Admin: Only Main Admin can correct attribution, creating an immutable AuditLog", async () => {
    // Sales Admin and Sales Rep cannot correct attribution
    const resSalesAdmin = await request(app)
      .post(`/api/platform/referrals/${merchantAId}/correction`)
      .set("Authorization", `Bearer ${salesAdminToken}`)
      .send({ newCreditedRepUserId: repBUserId, reason: "Sales admin attempting correction" });
    expect(resSalesAdmin.status).toBe(403);

    const resRep = await request(app)
      .post(`/api/platform/referrals/${merchantAId}/correction`)
      .set("Authorization", `Bearer ${repAToken}`)
      .send({ newCreditedRepUserId: repBUserId, reason: "Rep attempting correction" });
    expect(resRep.status).toBe(403);

    // Main Admin CAN correct attribution
    const resAdmin = await request(app)
      .post(`/api/platform/referrals/${merchantAId}/correction`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        newCreditedRepUserId: repBUserId,
        reason: "Executive review: credited to Rep B",
      });

    expect(resAdmin.status).toBe(200);
    expect(resAdmin.body.creditedRepId).toBe(repBUserId);

    // Verify AuditLog was recorded
    const auditRes = await request(app)
      .get(`/api/platform/audit?merchantId=${merchantAId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(auditRes.status).toBe(200);
    expect(auditRes.body).toBeInstanceOf(Array);
    const correctionAudit = auditRes.body.find(
      (a: any) => a.action === "ATTRIBUTION_CORRECTION" && a.merchantId === merchantAId,
    );
    expect(correctionAudit).toBeTruthy();
    expect(correctionAudit.actorId).toBe(adminUserId);
    expect(correctionAudit.before.creditedRepId).toBe(repAUserId);
    expect(correctionAudit.after.creditedRepId).toBe(repBUserId);

    // Reset creditedRepId back to Rep A for test repeatability
    await prisma.merchant.update({
      where: { id: merchantAId },
      data: { creditedRepId: repAUserId },
    });
  });

  it("8. Platform Admin: List merchants, update status, and track audit history", async () => {
    // 1. List merchants
    const resList = await request(app)
      .get("/api/platform/merchants")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(resList.status).toBe(200);
    expect(resList.body).toBeInstanceOf(Array);
    expect(resList.body.length).toBeGreaterThanOrEqual(2);

    const demoLiving = resList.body.find((m: any) => m.id === merchantBId);
    expect(demoLiving).toBeTruthy();
    expect(demoLiving.name).toBe("Demo Living");

    // 2. Suspend merchant
    const resSuspend = await request(app)
      .patch(`/api/platform/merchants/${merchantBId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "SUSPENDED" });

    expect(resSuspend.status).toBe(200);
    expect(resSuspend.body.status).toBe("SUSPENDED");

    // 3. Reactivate merchant
    const resActive = await request(app)
      .patch(`/api/platform/merchants/${merchantBId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "ACTIVE" });

    expect(resActive.status).toBe(200);
    expect(resActive.body.status).toBe("ACTIVE");

    // 4. Unauthorized users get 403 on platform routes
    const resForbidden = await request(app)
      .get("/api/platform/merchants")
      .set("Authorization", `Bearer ${merchantAToken}`);
    expect(resForbidden.status).toBe(403);
  });
});
