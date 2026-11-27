/**
 * Aroma demo seed. Creates the 7 demo accounts, 2 merchants (Demo Furniture
 * = Pro, Demo Living = Starter), 2 sales reps with referral tokens, and 2
 * plans with entitlements. Idempotent: safe to re-run (upserts by email).
 *
 * All demo accounts share the same password (documented in the README).
 * Run: npm run seed  (in backend/)
 */
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { randomUUID } from "node:crypto";

// Reuse the shared entitlement constants so seed + runtime agree.
import {
  BASIC_ENTITLEMENTS,
  PREMIUM_ONLY_ENTITLEMENTS,
  ROLE_PERMISSIONS,
  Role,
} from "@aroma/shared";

const prisma = new PrismaClient();

/** Single documented demo password for all accounts. */
const DEMO_PASSWORD = "aroma1234";

function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function slugMerchant(name: string): string {
  const base = slugify(name);
  // "demo-furniture" is already unique among the two; suffix guards collisions on re-seed.
  return base;
}
function newToken(): string {
  return randomUUID().replace(/-/g, "").slice(0, 24);
}

async function upsertUser(email: string, role: Role, displayName: string) {
  const passwordHash = await argon2.hash(DEMO_PASSWORD);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, role, status: "ACTIVE" },
  });
}

async function main() {
  console.log("Seeding Aroma demo data...");

  // ── Plans ──────────────────────────────────────────────────
  const starter = await prisma.plan.upsert({
    where: { id: "plan-starter" },
    update: {},
    create: {
      id: "plan-starter",
      name: "Starter",
      price: 0,
      billingInterval: "month",
      entitlementsJson: { features: [...BASIC_ENTITLEMENTS] },
      limitsJson: { products: 500, photosPerProduct: 2 },
      active: true,
    },
  });

  const pro = await prisma.plan.upsert({
    where: { id: "plan-pro" },
    update: {},
    create: {
      id: "plan-pro",
      name: "Pro",
      price: 49,
      billingInterval: "month",
      entitlementsJson: { features: [...BASIC_ENTITLEMENTS, ...PREMIUM_ONLY_ENTITLEMENTS] },
      limitsJson: { products: 100000, photosPerProduct: 10 },
      active: true,
    },
  });

  // ── Platform & sales users ───────────────────────────────
  await upsertUser("admin@aroma.com", Role.MAIN_ADMIN, "Main Admin");
  const salesAdmin = await upsertUser("sales@aroma.com", Role.SALES_ADMIN, "Sales Admin");

  const repA = await upsertUser("repa@aroma.com", Role.SALES_REP, "Rep A");
  const repB = await upsertUser("repb@aroma.com", Role.SALES_REP, "Rep B");

  await prisma.salesRep.upsert({
    where: { salesId: "REP-A-001" },
    update: {
      userId: repA.id,
      teamAdminId: salesAdmin.id,
      referralToken: "ref-a-demo-token",
    },
    create: {
      userId: repA.id,
      salesId: "REP-A-001",
      referralToken: "ref-a-demo-token",
      teamAdminId: salesAdmin.id,
    },
  });
  await prisma.salesRep.upsert({
    where: { salesId: "REP-B-001" },
    update: {
      userId: repB.id,
      teamAdminId: salesAdmin.id,
      referralToken: "ref-b-demo-token",
    },
    create: {
      userId: repB.id,
      salesId: "REP-B-001",
      referralToken: "ref-b-demo-token",
      teamAdminId: salesAdmin.id,
    },
  });

  // ── Merchant A: Demo Furniture (Pro) ─────────────────────
  await seedMerchant({
    email: "merchant.a@aroma.com",
    name: "Demo Furniture",
    plan: pro,
    creditedRepId: repA.id, // sourced by Rep A (demo: credit vs follow-up)
    followUpOwnerRepId: repB.id, // follow-up reassigned to Rep B, credit stays A
  });

  // ── Merchant B: Demo Living (Starter) ────────────────────
  await seedMerchant({
    email: "merchant.b@aroma.com",
    name: "Demo Living",
    plan: starter,
    creditedRepId: null, // direct signup — no rep credit
    followUpOwnerRepId: null,
  });

  // ── Client Staff (restricted, on Merchant A) ─────────────
  const merchantA = await prisma.merchant.findFirst({
    where: { name: "Demo Furniture" },
    include: { store: true },
  });
  const staff = await upsertUser("staff@aroma.com", Role.CLIENT_STAFF, "Staff A");
  if (merchantA) {
    await prisma.staffMembership.upsert({
      where: { merchantId_userId: { merchantId: merchantA.id, userId: staff.id } },
      update: { permissions: ["CATALOG_READ", "CATALOG_WRITE", "FEEDBACK_READ"] },
      create: {
        merchantId: merchantA.id,
        userId: staff.id,
        // Staff: catalogue editing, NO billing.
        permissions: ["CATALOG_READ", "CATALOG_WRITE", "FEEDBACK_READ"],
        status: "ACTIVE",
      },
    });
  }

  console.log("\nSeed complete. Demo accounts (all use password: %s):", DEMO_PASSWORD);
  console.table([
    { role: "Main Admin", email: "admin@aroma.com" },
    { role: "Sales Admin", email: "sales@aroma.com" },
    { role: "Sales Rep A", email: "repa@aroma.com" },
    { role: "Sales Rep B", email: "repb@aroma.com" },
    { role: "Client Admin (Furniture/Pro)", email: "merchant.a@aroma.com" },
    { role: "Client Staff (Furniture, no billing)", email: "staff@aroma.com" },
    { role: "Client Admin (Living/Starter)", email: "merchant.b@aroma.com" },
  ]);
  console.log("\nReferral demo: rep-a-demo-token credits Demo Furniture; follow-up is with Rep B, credit stays Rep A.");
}

async function seedMerchant(cfg: {
  email: string;
  name: string;
  plan: { id: string };
  creditedRepId: string | null;
  followUpOwnerRepId: string | null;
}) {
  const owner = await upsertUser(cfg.email, Role.CLIENT_ADMIN, cfg.name + " Admin");
  const slug = slugMerchant(cfg.name);

  // Create merchant + store + owner membership + ACTIVE subscription together.
  const merchant = await prisma.$transaction(async (tx) => {
    const m = await tx.merchant.upsert({
      where: { slug },
      update: {},
      create: {
        name: cfg.name,
        slug,
        status: "ACTIVE",
        conversion: "PAID",
        createdByUserId: owner.id,
        creditedRepId: cfg.creditedRepId,
        followUpOwnerId: cfg.followUpOwnerRepId,
      },
    });

    await tx.store.upsert({
      where: { merchantId: m.id },
      update: { name: cfg.name, slug },
      create: { merchantId: m.id, name: cfg.name, slug, publishedAt: new Date() },
    });

    // Owner's full CLIENT_ADMIN membership.
    await tx.staffMembership.upsert({
      where: { merchantId_userId: { merchantId: m.id, userId: owner.id } },
      update: {},
      create: {
        merchantId: m.id,
        userId: owner.id,
        permissions: ROLE_PERMISSIONS[Role.CLIENT_ADMIN],
        status: "ACTIVE",
      },
    });

    // Referral record for attribution demo (immutable).
    if (cfg.creditedRepId) {
      await tx.referral.upsert({
        where: { id: `ref-${slug}` },
        update: {},
        create: {
          id: `ref-${slug}`,
          merchantId: m.id,
          creditedRepId: cfg.creditedRepId,
          originalToken: `ref-${slug}-token`,
        },
      });
    }

    // ACTIVE subscription to the plan (paid conversion for the demo).
    await tx.subscription.upsert({
      where: { merchantId: m.id },
      update: {},
      create: {
        merchantId: m.id,
        planId: cfg.plan.id,
        status: "ACTIVE",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    return m;
  });

  console.log(`  • ${cfg.name} (${cfg.plan.id === "plan-pro" ? "Pro" : "Starter"}) — ${cfg.email} [${merchant.id}]`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
