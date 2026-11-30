import { prisma } from "../../lib/prisma";
import { NotFoundError, ValidationError, ConflictError } from "../../lib/errors";
import { resolveEntitlements } from "@aroma/shared";
import type { BillingDetailsDTO, SubscriptionStatus } from "@aroma/shared";
import type { PaymentEventType } from "@prisma/client";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Interactive-transaction runner with P2028/P1017 retry.
 *
 * Supabase's pgbouncer (even in session mode) recycles idle server
 * connections; an interactive transaction opened on a stale session throws
 * P2028 ("Transaction not found"). Retrying is safe: if the first attempt
 * somehow committed, the idempotency guard on `eventId` makes the retry a
 * no-op duplicate. All-or-nothing per attempt — nothing mutates on P2028.
 */
async function runInTransaction<T>(
  fn: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<T>,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(fn);
    } catch (err) {
      lastErr = err;
      const code = (err as { code?: string } | null)?.code;
      if (code === "P2028" || code === "P1017") {
        // Stale pgbouncer session — back off briefly, then retry.
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export async function getBillingDetails(merchantId: string): Promise<BillingDetailsDTO> {
  const subscription = await prisma.subscription.findUnique({
    where: { merchantId },
    include: {
      plan: true,
      payments: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!subscription) {
    throw new NotFoundError("Subscription not found for this merchant");
  }

  const isPro = subscription.plan.name === "Pro";
  const entitlements = resolveEntitlements(
    subscription.status as SubscriptionStatus,
    isPro,
  );

  const limits = (subscription.plan.limitsJson as any) || {};

  return {
    subscription: {
      id: subscription.id,
      status: subscription.status as SubscriptionStatus,
      planId: subscription.plan.id,
      planName: subscription.plan.name,
      price: subscription.plan.price.toString(),
      billingInterval: subscription.plan.billingInterval,
      currentPeriodStart: subscription.currentPeriodStart
        ? subscription.currentPeriodStart.toISOString()
        : null,
      currentPeriodEnd: subscription.currentPeriodEnd
        ? subscription.currentPeriodEnd.toISOString()
        : null,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      effectiveChangeAt: subscription.effectiveChangeAt
        ? subscription.effectiveChangeAt.toISOString()
        : null,
      nextPlanId: subscription.nextPlanId,
    },
    entitlements,
    limits: {
      products: limits.products,
      photosPerProduct: limits.photosPerProduct,
    },
    payments: subscription.payments.map((p) => ({
      id: p.id,
      amount: p.amount.toString(),
      type: p.type,
      status: p.status,
      eventId: p.eventId,
      processedAt: p.processedAt ? p.processedAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}

export interface ProcessEventInput {
  eventId: string;
  type: PaymentEventType;
  merchantId?: string;
  subscriptionId?: string;
  amount?: number;
  payload?: any;
}

export async function processPaymentEvent(input: ProcessEventInput) {
  if (!input.eventId || !input.type) {
    throw new ValidationError("eventId and type are required");
  }

  // 1. CRITICAL IDEMPOTENCY GUARD:
  // If eventId already processed, return duplicate status with NO state mutation!
  const existingEvent = await prisma.paymentEvent.findUnique({
    where: { eventId: input.eventId },
  });

  if (existingEvent) {
    return {
      duplicate: true,
      status: "DUPLICATE",
      eventId: existingEvent.eventId,
      type: existingEvent.type,
      message: "Idempotent response: event already processed. No state change applied.",
      processedAt: existingEvent.processedAt,
    };
  }

  // 2. Resolve subscription
  let subWhere: any = {};
  if (input.subscriptionId) {
    subWhere = { id: input.subscriptionId };
  } else if (input.merchantId) {
    subWhere = { merchantId: input.merchantId };
  } else {
    throw new ValidationError("Must specify either subscriptionId or merchantId");
  }

  const subscription = await prisma.subscription.findFirst({
    where: subWhere,
    include: { plan: true },
  });

  if (!subscription) {
    throw new NotFoundError("Target subscription not found");
  }

  const now = new Date();
  let updatedStatus: any = subscription.status;
  let periodStart = subscription.currentPeriodStart;
  let periodEnd = subscription.currentPeriodEnd;
  let cancelAtEnd = subscription.cancelAtPeriodEnd;
  let effectiveChangeAt = subscription.effectiveChangeAt;
  let nextPlanId = subscription.nextPlanId;

  let paymentRecordStatus: "SUCCEEDED" | "FAILED" | null = null;
  const paymentAmount = input.amount ?? Number(subscription.plan.price);

  // 3. State transition logic for all 7 scenarios
  switch (input.type) {
    case "FIRST_PAYMENT_SUCCEEDED": {
      updatedStatus = "ACTIVE";
      periodStart = now;
      periodEnd = new Date(now.getTime() + THIRTY_DAYS_MS);
      cancelAtEnd = false;
      paymentRecordStatus = "SUCCEEDED";
      break;
    }
    case "FIRST_PAYMENT_FAILED": {
      updatedStatus = "PENDING";
      paymentRecordStatus = "FAILED";
      break;
    }
    case "RENEWAL_SUCCEEDED": {
      updatedStatus = "ACTIVE";
      const baseEnd = periodEnd && periodEnd > now ? periodEnd : now;
      periodEnd = new Date(baseEnd.getTime() + THIRTY_DAYS_MS);
      paymentRecordStatus = "SUCCEEDED";
      break;
    }
    case "RENEWAL_FAILED": {
      updatedStatus = "PAST_DUE";
      paymentRecordStatus = "FAILED";
      break;
    }
    case "RETRY_SUCCEEDED": {
      updatedStatus = "ACTIVE";
      paymentRecordStatus = "SUCCEEDED";
      break;
    }
    case "CANCEL_REQUESTED": {
      cancelAtEnd = true;
      effectiveChangeAt = periodEnd || now;
      break;
    }
    case "PLAN_CHANGE_SCHEDULED": {
      if (!input.payload?.nextPlanId) {
        throw new ValidationError("nextPlanId required in payload for PLAN_CHANGE_SCHEDULED");
      }
      nextPlanId = input.payload.nextPlanId;
      effectiveChangeAt = periodEnd || now;
      break;
    }
    default:
      throw new ValidationError(`Unknown payment event type: ${input.type}`);
  }

  // 4. Atomic transaction: create PaymentEvent, update Subscription, create Payment
  //    (P2028-aware: pgbouncer may recycle idle sessions; retries are safe
  //     because the eventId idempotency guard makes a re-dispatch a no-op.)
  const result = await runInTransaction(async (tx) => {
    const event = await tx.paymentEvent.create({
      data: {
        subscriptionId: subscription.id,
        eventId: input.eventId,
        type: input.type,
        payloadJson: input.payload ?? null,
        status: "PROCESSED",
        processedAt: now,
      },
    });

    const updatedSub = await tx.subscription.update({
      where: { id: subscription.id },
      data: {
        status: updatedStatus,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: cancelAtEnd,
        effectiveChangeAt,
        nextPlanId,
      },
      include: { plan: true },
    });

    if (paymentRecordStatus) {
      await tx.payment.create({
        data: {
          subscriptionId: subscription.id,
          amount: paymentAmount,
          type: input.type.includes("RENEWAL") ? "RENEWAL" : "SUBSCRIPTION",
          status: paymentRecordStatus,
          eventId: input.eventId,
          processedAt: now,
        },
      });
    }

    return { event, updatedSub };
  });

  return {
    duplicate: false,
    status: "PROCESSED",
    eventId: result.event.eventId,
    type: result.event.type,
    subscriptionStatus: result.updatedSub.status,
    currentPeriodEnd: result.updatedSub.currentPeriodEnd,
    cancelAtPeriodEnd: result.updatedSub.cancelAtPeriodEnd,
    nextPlanId: result.updatedSub.nextPlanId,
  };
}

export async function cancelMerchantSubscription(merchantId: string) {
  const sub = await prisma.subscription.findUnique({ where: { merchantId } });
  if (!sub) throw new NotFoundError("Subscription not found");

  const eventId = `evt_cancel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  return processPaymentEvent({
    eventId,
    type: "CANCEL_REQUESTED",
    merchantId,
  });
}

export async function scheduleMerchantPlanChange(merchantId: string, nextPlanId: string) {
  const sub = await prisma.subscription.findUnique({ where: { merchantId } });
  if (!sub) throw new NotFoundError("Subscription not found");

  const eventId = `evt_planchange_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  return processPaymentEvent({
    eventId,
    type: "PLAN_CHANGE_SCHEDULED",
    merchantId,
    payload: { nextPlanId },
  });
}
