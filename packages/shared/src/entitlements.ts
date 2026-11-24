import type { SubscriptionStatus } from "./types/dto";

/**
 * Plan entitlement capabilities. A single server-side resolver derives these
 * from (plan, subscription status, effective dates) and the API enforces the
 * same set — the frontend only reads the resolved list to enable/disable
 * controls. Never trust a frontend feature flag.
 *
 * Starter (demo): basic catalogue only.
 * Pro (demo): everything — banner, multiple photos, video, AR preview, analytics.
 */
export const ENTITLEMENTS = [
  "BANNER_UPLOAD",
  "MULTI_PHOTO",
  "PRODUCT_VIDEO",
  "AR_VIEWER",
  "CUSTOM_THEME",
  "ADVANCED_ANALYTICS",
] as const;

export type Entitlement = (typeof ENTITLEMENTS)[number];

export const entitlementKeys = [...ENTITLEMENTS];

/**
 * Which entitlements are gated on the premium tier vs. always-available.
 * Public catalogue browsing is ALWAYS available (basic mode survives a
 * billing failure / downgrade) — only these premium capabilities are
 * restricted.
 */
export const BASIC_ENTITLEMENTS: Entitlement[] = ["CUSTOM_THEME"];

export const PREMIUM_ONLY_ENTITLEMENTS: Entitlement[] = [
  "BANNER_UPLOAD",
  "MULTI_PHOTO",
  "PRODUCT_VIDEO",
  "AR_VIEWER",
  "ADVANCED_ANALYTICS",
];

/**
 * Resolve the entitlement set for a subscription.
 *
 * Rules (PRD policy D-03 / subscription table):
 *  - ACTIVE: full entitlements.
 *  - PAST_DUE / CANCELED / CANCEL_SCHEDULED / SUSPENDED / TRIAL / PENDING:
 *      premium features restricted; basic (CUSTOM_THEME) retained.
 * The caller passes a *resolved* status, so this is pure and unit-testable.
 */
export function resolveEntitlements(
  status: SubscriptionStatus,
  isPremiumPlan: boolean,
): Entitlement[] {
  const active = status === "ACTIVE" || status === "CANCEL_SCHEDULED";
  const premium = active && isPremiumPlan;
  const set = new Set<Entitlement>(BASIC_ENTITLEMENTS);
  if (premium) for (const e of PREMIUM_ONLY_ENTITLEMENTS) set.add(e);
  return [...set];
}
