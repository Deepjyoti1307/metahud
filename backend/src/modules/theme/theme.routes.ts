import { Router, type Request, type Response, type NextFunction } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import {
  getThemeDraft,
  saveThemeDraft,
  publishTheme,
} from "./themeService";

export function themeRouter(): Router {
  const router = Router();

  // All theme management endpoints require authentication and merchant scope
  router.use("/theme", authenticate);

  // 1. Get current draft
  router.get(
    "/theme/draft",
    authorize({ action: "THEME_MANAGE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await getThemeDraft(merchantId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  // 2. Save draft (does NOT publish)
  router.put(
    "/theme/draft",
    authorize({ action: "THEME_MANAGE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await saveThemeDraft(merchantId, req.body);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  // 3. Publish theme (draft -> published, increment version, set publishedAt)
  router.post(
    "/theme/publish",
    authorize({ action: "THEME_MANAGE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const data = await publishTheme(merchantId);
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
