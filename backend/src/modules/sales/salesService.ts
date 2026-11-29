/**
 * Sales, Referrals & Attribution service.
 *
 * Key invariants:
 * - creditedRepId (who sourced the merchant) is immutable from signup.
 * - followUpOwnerId (who works the lead day-to-day) is freely reassignable
 *   by Sales Admin without touching credit.
 * - Only MAIN_ADMIN can correct attribution, which creates an immutable
 *   AuditLog entry recording actor, old/new rep, and reason.
 */

import { prisma } from "../../lib/prisma";
import { NotFoundError, ForbiddenError, ValidationError } from "../../lib/errors";

// ── Sales Dashboard (Sales Admin) ────────────────────────────

export async function getSalesDashboard() {
  // All reps with their credited merchants
  const reps = await prisma.salesRep.findMany({
    include: {
      user: { select: { id: true, email: true, role: true, status: true } },
    },
  });

  const repIds = reps.map((r) => r.userId);

  // All merchants that have a creditedRepId pointing to one of our reps
  const merchants = await prisma.merchant.findMany({
    where: { creditedRepId: { in: repIds } },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      conversion: true,
      creditedRepId: true,
      followUpOwnerId: true,
      createdAt: true,
    },
  });

  // Build per-rep breakdown
  const team = reps.map((rep) => {
    const credited = merchants.filter((m) => m.creditedRepId === rep.userId);
    const followUps = merchants.filter((m) => m.followUpOwnerId === rep.userId);
    return {
      repId: rep.id,
      userId: rep.userId,
      salesId: rep.salesId,
      email: rep.user.email,
      referralToken: rep.referralToken,
      creditedMerchants: credited.length,
      paidConversions: credited.filter((m) => m.conversion === "PAID").length,
      followUpCount: followUps.length,
    };
  });

  return {
    team,
    totalMerchants: merchants.length,
    totalPaid: merchants.filter((m) => m.conversion === "PAID").length,
  };
}

// ── Rep Referrals (Sales Rep own view) ───────────────────────

export async function getRepReferrals(userId: string) {
  let rep = await prisma.salesRep.findUnique({ where: { userId } });
  if (!rep) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user && (user.role === "SALES_ADMIN" || user.role === "MAIN_ADMIN" || user.role === "SALES_REP")) {
      const salesId = `REP-${user.role === "SALES_ADMIN" ? "ADMIN" : user.id.slice(0, 4).toUpperCase()}`;
      const token = `ref-${user.role === "SALES_ADMIN" ? "sales-lead" : user.id.slice(0, 6)}-token`;
      rep = await prisma.salesRep.upsert({
        where: { userId },
        update: {},
        create: {
          userId,
          salesId,
          referralToken: token,
        },
      });
    } else {
      throw new NotFoundError("Sales rep profile not found");
    }
  }

  const credited = await prisma.merchant.findMany({
    where: { creditedRepId: userId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      conversion: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return {
    repId: rep.id,
    salesId: rep.salesId,
    referralToken: rep.referralToken,
    referralLink: `/signup?ref=${rep.referralToken}`,
    credited,
  };
}

// ── Leads (Sales Admin + Sales Rep) ──────────────────────────

export async function getLeads(opts: { repId?: string }) {
  // Leads are merchants in our system (each merchant signup is a lead)
  const where: Record<string, unknown> = {};
  if (opts.repId) {
    where.OR = [
      { creditedRepId: opts.repId },
      { followUpOwnerId: opts.repId },
    ];
  }

  const merchants = await prisma.merchant.findMany({
    where,
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      conversion: true,
      creditedRepId: true,
      followUpOwnerId: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return merchants;
}

// ── Follow-Up Assignment (Sales Admin) ───────────────────────

export async function reassignFollowUp(
  merchantId: string,
  newOwnerUserId: string,
  assignedByUserId: string,
) {
  const merchant = await prisma.merchant.findUnique({
    where: { id: merchantId },
    select: { id: true, followUpOwnerId: true, creditedRepId: true },
  });
  if (!merchant) throw new NotFoundError("Merchant not found");

  // Verify the new owner is actually a sales rep
  const newRep = await prisma.salesRep.findUnique({ where: { userId: newOwnerUserId } });
  if (!newRep) throw new ValidationError("Target user is not a sales rep");

  const previousOwnerId = merchant.followUpOwnerId;

  // Update followUpOwnerId — creditedRepId stays untouched (invariant!)
  const updated = await prisma.$transaction(async (tx) => {
    const m = await tx.merchant.update({
      where: { id: merchantId },
      data: { followUpOwnerId: newOwnerUserId },
      select: {
        id: true,
        name: true,
        creditedRepId: true,
        followUpOwnerId: true,
      },
    });

    // Record the assignment
    await tx.followUpAssignment.create({
      data: {
        merchantId,
        ownerRepId: newOwnerUserId,
        assignedById: assignedByUserId,
        previousOwnerRepId: previousOwnerId,
      },
    });

    return m;
  });

  return updated;
}

// ── Attribution Correction (Main Admin ONLY) ─────────────────

export async function correctAttribution(
  merchantOrReferralId: string,
  newCreditedRepUserId: string,
  reason: string,
  actorUserId: string,
) {
  if (!reason || reason.trim().length < 3) {
    throw new ValidationError("Correction reason is required (min 3 chars)");
  }

  const merchant = await prisma.merchant.findFirst({
    where: {
      OR: [
        { id: merchantOrReferralId },
        { referrals: { some: { id: merchantOrReferralId } } },
      ],
    },
    select: { id: true, creditedRepId: true, name: true },
  });
  if (!merchant) throw new NotFoundError("Merchant not found");

  const merchantId = merchant.id;

  // Verify the new rep exists
  const newRep = await prisma.salesRep.findUnique({ where: { userId: newCreditedRepUserId } });
  if (!newRep) throw new ValidationError("Target user is not a sales rep");

  const previousRepId = merchant.creditedRepId;

  const result = await prisma.$transaction(async (tx) => {
    // 1. Update merchant's creditedRepId
    const updated = await tx.merchant.update({
      where: { id: merchantId },
      data: { creditedRepId: newCreditedRepUserId },
      select: {
        id: true,
        name: true,
        creditedRepId: true,
        followUpOwnerId: true,
      },
    });

    // 2. Create a new Referral record for correction history
    await tx.referral.create({
      data: {
        merchantId,
        creditedRepId: newCreditedRepUserId,
        correctedById: actorUserId,
        correctedAt: new Date(),
        correctionReason: reason.trim(),
      },
    });

    // 3. Immutable audit log entry
    await tx.auditLog.create({
      data: {
        actorUserId,
        merchantId,
        action: "ATTRIBUTION_CORRECTION",
        entityType: "Merchant",
        entityId: merchantId,
        beforeJson: { creditedRepId: previousRepId },
        afterJson: { creditedRepId: newCreditedRepUserId },
      },
    });

    return updated;
  });

  return result;
}

// ── Platform Admin: Merchants List ───────────────────────────

export async function listMerchants() {
  const merchants = await prisma.merchant.findMany({
    include: {
      store: { select: { id: true, slug: true, name: true, publishedAt: true } },
      subscriptions: {
        select: { status: true, plan: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return merchants.map((m) => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    status: m.status,
    conversion: m.conversion,
    creditedRepId: m.creditedRepId,
    followUpOwnerId: m.followUpOwnerId,
    store: m.store,
    plan: m.subscriptions[0]?.plan?.name ?? null,
    subscriptionStatus: m.subscriptions[0]?.status ?? null,
    createdAt: m.createdAt.toISOString(),
  }));
}

// ── Platform Admin: Update Merchant Status ───────────────────

export async function updateMerchantStatus(
  merchantId: string,
  status: "ACTIVE" | "SUSPENDED",
  actorUserId: string,
) {
  const merchant = await prisma.merchant.findUnique({ where: { id: merchantId } });
  if (!merchant) throw new NotFoundError("Merchant not found");

  const updated = await prisma.$transaction(async (tx) => {
    const m = await tx.merchant.update({
      where: { id: merchantId },
      data: { status },
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        merchantId,
        action: "MERCHANT_STATUS_UPDATE",
        entityType: "Merchant",
        entityId: merchantId,
        beforeJson: { status: merchant.status },
        afterJson: { status },
      },
    });

    return m;
  });

  return updated;
}

// ── Platform Admin: Audit Log ────────────────────────────────

export async function getAuditLog(opts: { merchantId?: string; limit?: number }) {
  const where: Record<string, unknown> = {};
  if (opts.merchantId) where.merchantId = opts.merchantId;

  const logs = await prisma.auditLog.findMany({
    where,
    include: {
      merchant: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: opts.limit ?? 100,
  });

  const actorIds = Array.from(new Set(logs.map((l) => l.actorUserId)));
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, email: true },
  });
  const actorMap = new Map(actors.map((a) => [a.id, a.email]));

  return logs.map((l) => ({
    id: l.id,
    actorId: l.actorUserId,
    actorEmail: actorMap.get(l.actorUserId) ?? null,
    merchantId: l.merchantId,
    merchantName: l.merchant?.name ?? null,
    action: l.action,
    entityType: l.entityType,
    entityId: l.entityId,
    before: l.beforeJson,
    after: l.afterJson,
    createdAt: l.createdAt.toISOString(),
  }));
}
