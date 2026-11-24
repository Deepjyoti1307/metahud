import type { Permission, Role } from "@aroma/shared";
import { ROLE_PERMISSIONS, hasPermission } from "@aroma/shared";

export interface NavItem {
  label: string;
  href: string;
  /** Permission the item requires; items lacking it are hidden. Omit for always-shown. */
  requires?: Permission;
}

export interface WorkspaceNav {
  key: "platform" | "sales" | "merchant";
  title: string;
  items: NavItem[];
}

/** The three role-group workspaces and their default (all) nav items. */
export const WORKSPACES: Record<WorkspaceNav["key"], WorkspaceNav> = {
  platform: {
    key: "platform",
    title: "Platform",
    items: [
      { label: "Merchants", href: "/platform/merchants", requires: "MERCHANT_READ" },
      { label: "Sales", href: "/platform/sales", requires: "SALES_ACCOUNT_CREATE" },
      { label: "Audit", href: "/platform/audit", requires: "AUDIT_READ" },
    ],
  },
  sales: {
    key: "sales",
    title: "Sales",
    items: [
      { label: "Referrals", href: "/sales/referrals", requires: "SALES_REFERRAL_READ_OWN" },
      { label: "Leads", href: "/sales/leads", requires: "SALES_LEAD_READ" },
      { label: "Team", href: "/sales/team", requires: "SALES_TEAM_READ" },
      { label: "Dashboard", href: "/sales" },
    ],
  },
  merchant: {
    key: "merchant",
    title: "Store",
    items: [
      { label: "Catalog", href: "/app/catalog", requires: "CATALOG_READ" },
      { label: "Categories", href: "/app/categories", requires: "CATALOG_READ" },
      { label: "Imports", href: "/app/imports", requires: "CATALOG_READ" },
      { label: "Theme", href: "/app/theme", requires: "THEME_MANAGE" },
      { label: "Media", href: "/app/media", requires: "MEDIA_WRITE" },
      { label: "Feedback", href: "/app/feedback", requires: "FEEDBACK_READ" },
      { label: "Staff", href: "/app/staff", requires: "STAFF_INVITE" },
      { label: "Billing", href: "/app/billing", requires: "BILLING_READ" },
    ],
  },
};

/** Which workspace a role uses, and its home path. */
export function workspaceForRole(role: Role): { key: WorkspaceNav["key"]; home: string } {
  switch (role) {
    case "MAIN_ADMIN":
      return { key: "platform", home: "/platform" };
    case "SALES_ADMIN":
    case "SALES_REP":
      return { key: "sales", home: "/sales" };
    default:
      return { key: "merchant", home: "/app" };
  }
}

/** Filter a workspace's items to those the role may see (default-deny). */
export function visibleNav(role: Role, membershipPermissions: Permission[] = []): NavItem[] {
  const ws = WORKSPACES[workspaceForRole(role).key];
  return ws.items.filter((item) =>
    item.requires
      ? hasPermission(role, item.requires, membershipPermissions)
      : true,
  );
}

export { ROLE_PERMISSIONS };
