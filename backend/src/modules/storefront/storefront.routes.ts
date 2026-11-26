import { Router, type Request, type Response, type NextFunction } from "express";
import { publicProductQuerySchema } from "@aroma/shared";
import { validate } from "../../middleware/validate";
import {
  getStoreBySlug,
  getStoreCategories,
  listStoreProducts,
  getStoreProduct,
} from "./storefrontService";

export function storefrontRouter(): Router {
  const router = Router();

  // Public store landing + published theme settings
  router.get(
    "/public/stores/:slug",
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const store = await getStoreBySlug(req.params.slug);
        res.json({ ok: true, data: store });
      } catch (err) {
        next(err);
      }
    },
  );

  // Public category hierarchy
  router.get(
    "/public/stores/:slug/categories",
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const categories = await getStoreCategories(req.params.slug);
        res.json({ ok: true, data: categories });
      } catch (err) {
        next(err);
      }
    },
  );

  // Public paginated product catalogue (published only)
  router.get(
    "/public/stores/:slug/products",
    validate("query", publicProductQuerySchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await listStoreProducts(req.params.slug, req.query as any);
        res.json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  // Public product detail (published only)
  router.get(
    "/public/stores/:slug/products/:productSlug",
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const product = await getStoreProduct(
          req.params.slug,
          req.params.productSlug,
        );
        res.json({ ok: true, data: product });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
