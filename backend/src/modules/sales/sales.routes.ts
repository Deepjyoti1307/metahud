/**
 * Sales & Platform Admin routes.
 *
 * Sales routes:
 *   GET  /api/sales/dashboard          — Sales Admin team overview
 *   GET  /api/sales/referrals          — Rep's own referral link + credited signups
 *   GET  /api/sales/leads              — Leads list (all for admin, assigned for rep)
 *   PATCH /api/sales/leads/:id/assignment — Reassign followUpOwnerId (Sales Admin)
 *
 * Platform routes:
 *   GET  /api/platform/merchants       — All merchants (Main Admin)
 *   PATCH /api/platform/merchants/:id/status — Activate/suspend merchant
 *   POST /api/platform/referrals/:id/correction — Attribution correction + audit
 *   GET  /api/platform/audit           — Audit log timeline
 */

import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { hasPermission, type Permission } from "@aroma/shared";
import { ForbiddenError } from "../../lib/errors";
import {
  getSalesDashboard,
  getRepReferrals,
  getLeads,
  reassignFollowUp,
  correctAttribution,
  listMerchants,
  updateMerchantStatus,
  getAuditLog,
} from "./salesService";

/**
 * Simple role-gated middleware for platform/sales routes.
 * These routes are NOT merchant-scoped (no x-merchant-id), so we
 * check the permission matrix directly against the user's role.
 */
function requirePermission(action: Permission) {
  return (req: any, res: any, next: any) => {
    if (!req.user) return next(new ForbiddenError("Authentication required"));
    if (!hasPermission(req.user.role, action)) {
      return next(new ForbiddenError(`Missing permission: ${action}`));
    }
    next();
  };
}

export function salesRouter() {
  const router = Router();

  // All sales routes require authentication
  router.use("/sales", authenticate);

  // ── Sales Admin: Team Dashboard ──────────────────────────

  router.get("/sales/dashboard", requirePermission("SALES_TEAM_READ"), async (_req, res, next) => {
    try {
      const data = await getSalesDashboard();
      res.json(data);
    } catch (e) {
      next(e);
    }
  });

  // ── Sales Rep: Own Referrals ─────────────────────────────

  router.get("/sales/referrals", requirePermission("SALES_REFERRAL_READ_OWN"), async (req, res, next) => {
    try {
      const data = await getRepReferrals(req.user!.id);
      res.json(data);
    } catch (e) {
      next(e);
    }
  });

  // ── Leads ────────────────────────────────────────────────

  router.get("/sales/leads", async (req, res, next) => {
    try {
      const role = req.user!.role;
      // Sales Admin sees all leads, Sales Rep sees only their assigned
      if (role === "SALES_ADMIN") {
        if (!hasPermission(role, "SALES_LEAD_READ")) {
          return next(new ForbiddenError());
        }
        const data = await getLeads({});
        res.json(data);
      } else if (role === "SALES_REP") {
        if (!hasPermission(role, "SALES_LEAD_READ_ASSIGNED")) {
          return next(new ForbiddenError());
        }
        const data = await getLeads({ repId: req.user!.id });
        res.json(data);
      } else {
        next(new ForbiddenError());
      }
    } catch (e) {
      next(e);
    }
  });

  // ── Reassign Follow-Up Owner (Sales Admin) ───────────────

  router.patch(
    "/sales/leads/:id/assignment",
    requirePermission("SALES_FOLLOWUP_ASSIGN"),
    async (req, res, next) => {
      try {
        const { newOwnerUserId } = req.body;
        const result = await reassignFollowUp(req.params.id, newOwnerUserId, req.user!.id);
        res.json(result);
      } catch (e) {
        next(e);
      }
    },
  );

  return router;
}

export function platformRouter() {
  const router = Router();

  router.use("/platform", authenticate);

  // ── List All Merchants ───────────────────────────────────

  router.get("/platform/merchants", requirePermission("MERCHANT_READ"), async (_req, res, next) => {
    try {
      const data = await listMerchants();
      res.json(data);
    } catch (e) {
      next(e);
    }
  });

  // ── Update Merchant Status ───────────────────────────────

  router.patch(
    "/platform/merchants/:id/status",
    requirePermission("MERCHANT_STATUS_UPDATE"),
    async (req, res, next) => {
      try {
        const { status } = req.body;
        const result = await updateMerchantStatus(req.params.id, status, req.user!.id);
        res.json(result);
      } catch (e) {
        next(e);
      }
    },
  );

  // ── Attribution Correction (Main Admin ONLY) ─────────────

  router.post(
    "/platform/referrals/:id/correction",
    requirePermission("REFERRAL_ATTRIBUTION_CORRECT"),
    async (req, res, next) => {
      try {
        const { newCreditedRepUserId, reason } = req.body;
        const result = await correctAttribution(
          req.params.id,
          newCreditedRepUserId,
          reason,
          req.user!.id,
        );
        res.json(result);
      } catch (e) {
        next(e);
      }
    },
  );

  // ── Audit Log ────────────────────────────────────────────

  router.get("/platform/audit", requirePermission("AUDIT_READ"), async (req, res, next) => {
    try {
      const merchantId = req.query.merchantId as string | undefined;
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const data = await getAuditLog({ merchantId, limit });
      res.json(data);
    } catch (e) {
      next(e);
    }
  });

  return router;
}
