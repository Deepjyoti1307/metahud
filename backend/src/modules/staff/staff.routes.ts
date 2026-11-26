import { Router, type Request, type Response, type NextFunction } from "express";
import {
  createStaffInviteSchema,
  updateStaffPermissionsSchema,
  staffInviteAcceptSchema,
} from "@aroma/shared";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import {
  listStaff,
  createInvite,
  acceptInvite,
  updatePermissions,
  removeStaff,
  revokeInvite,
} from "./staffService";
import { REFRESH_COOKIE, refreshCookieOpts } from "../auth/auth.routes";

export function staffRouter(): Router {
  const router = Router();

  // List staff memberships & pending invites for the active merchant
  router.get(
    "/store/staff",
    authenticate,
    authorize({ action: "STORE_MANAGE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await listStaff(merchantId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  // Create an expiring, single-use staff invite
  router.post(
    "/store/invites",
    authenticate,
    authorize({ action: "STAFF_INVITE", merchantScoped: true }),
    validate("body", createStaffInviteSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const invite = await createInvite(merchantId, req.user!.id, req.body);
        res.status(201).json({ ok: true, data: invite });
      } catch (err) {
        next(err);
      }
    },
  );

  // Revoke a pending staff invite
  router.delete(
    "/store/invites/:id",
    authenticate,
    authorize({ action: "STAFF_INVITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        await revokeInvite(merchantId, req.params.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  // Update permissions for a staff member (strictly blocks modifying owner or granting billing)
  router.patch(
    "/store/staff/:id/permissions",
    authenticate,
    authorize({ action: "STAFF_PERMISSION_MANAGE", merchantScoped: true }),
    validate("body", updateStaffPermissionsSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const updated = await updatePermissions(merchantId, req.params.id, req.body);
        res.json({ ok: true, data: updated });
      } catch (err) {
        next(err);
      }
    },
  );

  // Remove a staff member from the store
  router.delete(
    "/store/staff/:id",
    authenticate,
    authorize({ action: "STAFF_PERMISSION_MANAGE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        await removeStaff(merchantId, req.params.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  // Accept staff invite (public unauthenticated endpoint with single-use token)
  router.post(
    "/store/invites/accept",
    validate("body", staffInviteAcceptSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const session = await acceptInvite(req.body);
        res.cookie(REFRESH_COOKIE, session.refreshCookie, refreshCookieOpts());
        res.json({
          ok: true,
          user: session.user,
          accessToken: session.accessToken,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
