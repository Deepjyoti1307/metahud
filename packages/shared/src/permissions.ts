import { Role, ROLES } from "./roles";

/**
 * Operation-level permission constants shared by backend (RBAC) and
 * frontend (UI gating). Billing is intentionally separate from catalogue
 * editing — staff may have CATALOG_WRITE without any BILLING_* permission.
 */
export const PERMISSIONS = [
  // Platform
  "MERCHANT_READ",
  "MERCHANT_STATUS_UPDATE",
  "MERCHANT_PLAN_OVERRIDE",
  "SALES_ACCOUNT_CREATE",
  "REFERRAL_ATTRIBUTION_CORRECT",
  "AUDIT_READ",
  // Sales
  "SALES_TEAM_READ",
  "SALES_LEAD_READ",
  "SALES_FOLLOWUP_ASSIGN",
  "SALES_METRICS_READ",
  "SALES_REFERRAL_CREATE",
  "SALES_REFERRAL_READ_OWN",
  "SALES_LEAD_READ_ASSIGNED",
  "SALES_FOLLOWUP_UPDATE_ASSIGNED",
  // Merchant / staff
  "STORE_MANAGE",
  "CATALOG_READ",
  "CATALOG_WRITE",
  "CATEGORY_WRITE",
  "MEDIA_WRITE",
  "THEME_MANAGE",
  "STAFF_INVITE",
  "STAFF_PERMISSION_MANAGE",
  "SUBSCRIPTION_READ",
  "SUBSCRIPTION_MANAGE",
  "FEEDBACK_READ",
  "BILLING_READ",
  "BILLING_WRITE",
  // Public
  "STOREFRONT_READ_PUBLISHED",
  "FEEDBACK_CREATE",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const Permission = Object.fromEntries(
  PERMISSIONS.map((p) => [p, p]),
) as Record<Permission, string>;

/**
 * Role → permission matrix (default-deny base).
 * - Platform roles get global + audited actions.
 * - Sales roles are scoped to their team/assigned records (enforced in the
 *   query layer, not just here — the matrix states *capability*, the
 *   repository applies *scope*).
 * - Client Admin owns the tenant; staff get a subset granted via
 *   StaffMembership.permissions.
 */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  MAIN_ADMIN: [
    "MERCHANT_READ",
    "MERCHANT_STATUS_UPDATE",
    "MERCHANT_PLAN_OVERRIDE",
    "SALES_ACCOUNT_CREATE",
    "REFERRAL_ATTRIBUTION_CORRECT",
    "AUDIT_READ",
    "SALES_TEAM_READ",
    "SALES_LEAD_READ",
    "SALES_FOLLOWUP_ASSIGN",
    "SALES_METRICS_READ",
    "SALES_REFERRAL_CREATE",
    "SALES_REFERRAL_READ_OWN",
  ],
  SALES_ADMIN: [
    "SALES_TEAM_READ",
    "SALES_LEAD_READ",
    "SALES_FOLLOWUP_ASSIGN",
    "SALES_METRICS_READ",
    "SALES_REFERRAL_CREATE",
    "SALES_REFERRAL_READ_OWN",
  ],
  SALES_REP: [
    "SALES_REFERRAL_CREATE",
    "SALES_REFERRAL_READ_OWN",
    "SALES_LEAD_READ_ASSIGNED",
    "SALES_FOLLOWUP_UPDATE_ASSIGNED",
  ],
  CLIENT_ADMIN: [
    "STORE_MANAGE",
    "CATALOG_READ",
    "CATALOG_WRITE",
    "CATEGORY_WRITE",
    "MEDIA_WRITE",
    "THEME_MANAGE",
    "STAFF_INVITE",
    "STAFF_PERMISSION_MANAGE",
    "SUBSCRIPTION_READ",
    "SUBSCRIPTION_MANAGE",
    "FEEDBACK_READ",
    "BILLING_READ",
    "BILLING_WRITE",
  ],
  CLIENT_STAFF: [
    // Default staff: catalogue editing, never billing. Extended per-invite.
    "CATALOG_READ",
    "FEEDBACK_READ",
  ],
};

/** Public-facing permissions (no auth required). */
export const PUBLIC_PERMISSIONS: Permission[] = [
  "STOREFRONT_READ_PUBLISHED",
  "FEEDBACK_CREATE",
];

export function permissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

/**
 * Does this user satisfy `action` for a merchant resource?
 * Platform roles bypass tenant scope; client roles are checked against their
 * membership permissions (passed in). Caller still enforces tenant scope in
 * the repository layer — this is capability, not authorization of a target.
 */
export function hasPermission(
  role: Role,
  action: Permission,
  membershipPermissions: Permission[] = [],
): boolean {
  if (PUBLIC_PERMISSIONS.includes(action)) return true;
  if (role === "MAIN_ADMIN") return ROLE_PERMISSIONS.MAIN_ADMIN.includes(action);
  if (role === "SALES_ADMIN" || role === "SALES_REP") {
    return ROLE_PERMISSIONS[role].includes(action);
  }
  // Client roles: capability must be explicitly granted to the membership.
  if (role === "CLIENT_ADMIN") {
    return ROLE_PERMISSIONS.CLIENT_ADMIN.includes(action);
  }
  // CLIENT_STAFF: only what the invite granted.
  return membershipPermissions.includes(action);
}

export { ROLES };
