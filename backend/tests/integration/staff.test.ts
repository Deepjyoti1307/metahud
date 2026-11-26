import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/server";
import { prisma } from "../../src/lib/prisma";

const app = createApp();

describe("Phase 1: Staff Invites, RBAC & Tenant Isolation", () => {
  let merchantAToken: string;
  let merchantAId: string;
  let merchantBToken: string;
  let merchantBId: string;
  let staffAToken: string;

  beforeAll(async () => {
    // Login as Merchant A (Client Admin)
    const resA = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.a@aroma.demo", password: "aroma1234" });
    expect(resA.status).toBe(200);
    merchantAToken = resA.body.accessToken;

    const meA = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantAToken}`);
    merchantAId = meA.body.memberships[0].merchantId;

    // Login as Merchant B (Client Admin)
    const resB = await request(app)
      .post("/api/auth/login")
      .send({ email: "merchant.b@aroma.demo", password: "aroma1234" });
    expect(resB.status).toBe(200);
    merchantBToken = resB.body.accessToken;

    const meB = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${merchantBToken}`);
    merchantBId = meB.body.memberships[0].merchantId;

    // Login as Staff A (Client Staff under Merchant A)
    const resStaff = await request(app)
      .post("/api/auth/login")
      .send({ email: "staff.a@aroma.demo", password: "aroma1234" });
    expect(resStaff.status).toBe(200);
    staffAToken = resStaff.body.accessToken;
  }, 45000);

  it("1. Merchant A can list staff and sees owner + existing staff A", async () => {
    const res = await request(app)
      .get("/api/store/staff")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(Array.isArray(res.body.data.members)).toBe(true);
    const emails = res.body.data.members.map((m: { email: string }) => m.email);
    expect(emails).toContain("merchant.a@aroma.demo");
    expect(emails).toContain("staff.a@aroma.demo");
  });

  it("2. Cross-tenant isolation: Merchant B cannot access Merchant A staff list", async () => {
    const res = await request(app)
      .get("/api/store/staff")
      .set("Authorization", `Bearer ${merchantBToken}`)
      .set("x-merchant-id", merchantAId); // Attempting to inspect Merchant A

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("3. Staff A (CLIENT_STAFF) cannot list store staff or invite new staff (default deny)", async () => {
    // Staff A tries to list staff
    const listRes = await request(app)
      .get("/api/store/staff")
      .set("Authorization", `Bearer ${staffAToken}`)
      .set("x-merchant-id", merchantAId);
    expect(listRes.status).toBe(403);

    // Staff A tries to create an invite
    const inviteRes = await request(app)
      .post("/api/store/invites")
      .set("Authorization", `Bearer ${staffAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        email: "rogue.invite@aroma.demo",
        permissions: ["CATALOG_READ"],
      });
    expect(inviteRes.status).toBe(403);
  });

  it("4. Schema enforces restriction: Client Admin cannot grant BILLING permissions to staff", async () => {
    const res = await request(app)
      .post("/api/store/invites")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        email: "billing.attempt@aroma.demo",
        permissions: ["BILLING_READ"], // Prohibited!
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  let inviteToken: string;
  const testNewEmail = `new.hire.${Date.now()}@aroma.demo`;

  it("5. Merchant A creates a valid staff invite with hashed token", async () => {
    const res = await request(app)
      .post("/api/store/invites")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        email: testNewEmail,
        permissions: ["CATALOG_READ", "CATALOG_WRITE", "CATEGORY_WRITE"],
      });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.email).toBe(testNewEmail);
    expect(res.body.data.inviteToken).toBeDefined();
    inviteToken = res.body.data.inviteToken;

    // Verify raw token is NOT stored in plain text in database
    const inDb = await prisma.staffInvite.findFirst({
      where: { email: testNewEmail },
    });
    expect(inDb).not.toBeNull();
    expect(inDb?.tokenHash).not.toBe(inviteToken);
  });

  it("6. New user accepts invite, receives JWT session, and inherits exact granted permissions", async () => {
    const res = await request(app)
      .post("/api/store/invites/accept")
      .send({
        token: inviteToken,
        password: "securePassword123",
      });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.user.email).toBe(testNewEmail);
    expect(res.body.accessToken).toBeDefined();

    const newAccessToken = res.body.accessToken;

    // Verify /me confirms their membership in Merchant A
    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${newAccessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.memberships.length).toBe(1);
    expect(meRes.body.memberships[0].merchantId).toBe(merchantAId);
    expect(meRes.body.memberships[0].permissions).toEqual(
      expect.arrayContaining(["CATALOG_READ", "CATALOG_WRITE", "CATEGORY_WRITE"]),
    );
  });

  it("7. Re-accepting the same invite token is rejected with 409 Conflict", async () => {
    const res = await request(app)
      .post("/api/store/invites/accept")
      .send({
        token: inviteToken,
        password: "securePassword123",
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("8. Client Admin can update permissions of the new staff member", async () => {
    // Get staff member membership ID
    const listRes = await request(app)
      .get("/api/store/staff")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    const target = listRes.body.data.members.find(
      (m: { email: string }) => m.email === testNewEmail,
    );
    expect(target).toBeDefined();

    const updateRes = await request(app)
      .patch(`/api/store/staff/${target.id}/permissions`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        permissions: ["CATALOG_READ", "FEEDBACK_READ"],
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.ok).toBe(true);
    expect(updateRes.body.data.permissions).toEqual(["CATALOG_READ", "FEEDBACK_READ"]);
  });

  it("9. Client Admin cannot modify permissions of the store owner", async () => {
    const listRes = await request(app)
      .get("/api/store/staff")
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId);

    const owner = listRes.body.data.members.find(
      (m: { email: string }) => m.email === "merchant.a@aroma.demo",
    );
    expect(owner).toBeDefined();

    const res = await request(app)
      .patch(`/api/store/staff/${owner.id}/permissions`)
      .set("Authorization", `Bearer ${merchantAToken}`)
      .set("x-merchant-id", merchantAId)
      .send({
        permissions: ["CATALOG_READ"],
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });
});
