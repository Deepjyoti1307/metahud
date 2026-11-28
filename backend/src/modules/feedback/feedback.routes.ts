import { Router, type Request, type Response, type NextFunction } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import { createStoreFeedback, listMerchantFeedback } from "./feedbackService";

export function feedbackRouter(): Router {
  const router = Router();

  // 1. Public feedback / inquiry submission on storefront
  router.post(
    "/public/stores/:slug/feedback",
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await createStoreFeedback(req.params.slug, req.body);
        res.json({ ok: true, data: result });
      } catch (err) {
        next(err);
      }
    },
  );

  // 2. Merchant inbox: list received inquiries (authenticated + tenant scoped)
  router.get(
    "/feedback",
    authenticate,
    authorize({ action: "FEEDBACK_READ", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await listMerchantFeedback(merchantId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
