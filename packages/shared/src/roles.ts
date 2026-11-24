/**
 * Role enum shared between frontend and backend. Mirrors the Prisma `Role` enum.
 */
export const ROLES = [
  "MAIN_ADMIN",
  "SALES_ADMIN",
  "SALES_REP",
  "CLIENT_ADMIN",
  "CLIENT_STAFF",
] as const;

export type Role = (typeof ROLES)[number];

export const Role = {
  MAIN_ADMIN: "MAIN_ADMIN",
  SALES_ADMIN: "SALES_ADMIN",
  SALES_REP: "SALES_REP",
  CLIENT_ADMIN: "CLIENT_ADMIN",
  CLIENT_STAFF: "CLIENT_STAFF",
} as const satisfies Record<string, Role>;
