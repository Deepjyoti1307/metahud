import type { NextFunction, Request, Response } from "express";
import {
  hasPermission,
  type Permission,
  type Role,
} from "@aroma/shared";
import { prisma } from "../lib/prisma";
import { ApiError, ForbiddenError, UnauthorizedError, ValidationError } from "../lib/errors";

const PLATFORM_ROLES: Role[] = ["MAIN_ADMIN", "SALES_ADMIN", "SALES_REP"];

/**
 * Where a tenant action's target merchant comes from. We *accept* the
 * client-supplied id only to verify membership against it — it is never used
 * as authorization on its own (the "never trust client merchantId" invariant).
 */
function requestedMerchantId(req: Request): string | undefined {
  const fromHeader = req.header("x-merchant-id");
  if (fromHeader) return fromHeader;
  const fromQuery = req.query.merchantId;
  if (typeof fromQuery === "string" && fromQuery) return fromQuery;
  return undefined;
}

export interface AuthorizeOptions {
  action: Permission;
  /**
   * When true, resolve the target merchant from the request and verify the
   * user holds an active membership to it before the capability check.
   * Set this on every route that reads or writes a specific merchant's data.
   */
  merchantScoped?: boolean;
}

/**
 * RBAC + tenant isolation. Must run AFTER authenticate().
 *
 * - Platform roles: capability from the role matrix; MAIN_ADMIN is a global
 *   principal (still subject to the action capability, so e.g. a rep cannot
 *   call a platform-only mutation).
 * - Client roles: the target merchant is resolved and the user's active
 *   membership to THAT merchant is verified. Capability = role matrix for
 *   CLIENT_ADMIN, explicit membership permissions for CLIENT_STAFF.
 */
export function authorize({ action, merchantScoped }: AuthorizeOptions) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError("Authentication required");
      const role = req.user.role;

      if (PLATFORM_ROLES.includes(role)) {
        if (!hasPermission(role, action)) throw new ForbiddenError();
        next();
        return;
      }

      // ── Client roles: verify tenant membership, then capability ──
      const userId = req.user.id;
      const memberships = await prisma.staffMembership.findMany({
        where: { userId, status: "ACTIVE" },
        select: { merchantId: true, permissions: true, status: true },
      });

      type Member = { merchantId: string; permissions: Permission[] };
      const toMember = (m: (typeof memberships)[number]) =>
        ({ merchantId: m.merchantId, permissions: m.permissions } as Member);
      let membership: Member | undefined;
      if (merchantScoped) {
        const target = requestedMerchantId(req);
        if (!target) {
          throw new ValidationError("Missing merchant context (x-merchant-id or ?merchantId)");
        }
        const found = memberships.find((m) => m.merchantId === target);
        if (!found) throw new ForbiddenError("No membership for this merchant");
        membership = toMember(found);
      } else if (memberships.length === 1) {
        membership = toMember(memberships[0]);
      } else if (memberships.length === 0) {
        throw new ForbiddenError("No active merchant membership");
      } else {
        throw new ValidationError("Ambiguous tenant: multiple memberships, specify x-merchant-id");
      }

      const capability =
        role === "CLIENT_ADMIN"
          ? hasPermission(role, action) // from the role matrix
          : hasPermission(role, action, membership.permissions);
      if (!capability) throw new ForbiddenError(`Missing permission: ${action}`);

      const store = await prisma.store.findUnique({ where: { merchantId: membership.merchantId } });
      req.merchant = {
        merchantId: membership.merchantId,
        storeId: store?.id ?? "",
        permissions: membership.permissions,
      };
      next();
    } catch (e) {
      next(e instanceof ApiError ? e : new ForbiddenError("Authorization failed"));
    }
  };
}

/**
 * Convenience: the tenant the request is acting on, guaranteed to be a
 * membership the authenticated user holds. Throws if authorize() was not run.
 */
export function tenant(req: Request): { merchantId: string; storeId: string; permissions: string[] } {
  if (!req.merchant) throw new ApiError(403, "FORBIDDEN", "No tenant context (run authorize)");
  return req.merchant;
}
