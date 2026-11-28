import { Router, type Request, type Response, type NextFunction } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import {
  getBillingDetails,
  processPaymentEvent,
  cancelMerchantSubscription,
  scheduleMerchantPlanChange,
} from "./billingService";

export function billingRouter(): Router {
  const router = Router();

  // 1. Webhook / Simulator endpoint: can be called with payment event inputs (unauthenticated or signed)
  router.post("/billing/events", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await processPaymentEvent(req.body);
      res.json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  });

  // Authenticated merchant endpoints
  router.use(["/billing/subscription", "/billing/cancel", "/billing/plan-change"], authenticate);

  // 2. Get billing details & entitlements
  router.get(
    "/billing/subscription",
    authorize({ action: "BILLING_READ", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await getBillingDetails(merchantId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  // 3. Cancel subscription at period end
  router.post(
    "/billing/cancel",
    authorize({ action: "BILLING_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await cancelMerchantSubscription(merchantId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  // 4. Schedule plan upgrade/downgrade
  router.post(
    "/billing/plan-change",
    authorize({ action: "BILLING_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const { nextPlanId } = req.body;
        const data = await scheduleMerchantPlanChange(merchantId, nextPlanId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
