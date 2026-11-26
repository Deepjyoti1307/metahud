import { Router, type Request, type Response, type NextFunction } from "express";
import {
  categoryCreateSchema,
  categoryUpdateSchema,
  subcategoryCreateSchema,
  subcategoryUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
  productQuerySchema,
} from "@aroma/shared";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} from "./categoryService";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  setPublishStatus,
  archiveProduct,
} from "./productService";

export function catalogueRouter(): Router {
  const router = Router();

  // ─────────────────────────────────────────────────────────────
  // Categories & Subcategories
  // ─────────────────────────────────────────────────────────────

  router.get(
    "/catalog/categories",
    authenticate,
    authorize({ action: "CATALOG_READ", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const categories = await listCategories(merchantId);
        res.json({ ok: true, data: categories });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    "/catalog/categories",
    authenticate,
    authorize({ action: "CATEGORY_WRITE", merchantScoped: true }),
    validate("body", categoryCreateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const category = await createCategory(merchantId, req.body);
        res.status(201).json({ ok: true, data: category });
      } catch (err) {
        next(err);
      }
    },
  );

  router.patch(
    "/catalog/categories/:id",
    authenticate,
    authorize({ action: "CATEGORY_WRITE", merchantScoped: true }),
    validate("body", categoryUpdateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const category = await updateCategory(merchantId, req.params.id, req.body);
        res.json({ ok: true, data: category });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    "/catalog/categories/:id",
    authenticate,
    authorize({ action: "CATEGORY_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        await deleteCategory(merchantId, req.params.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    "/catalog/categories/:id/subcategories",
    authenticate,
    authorize({ action: "CATEGORY_WRITE", merchantScoped: true }),
    validate("body", subcategoryCreateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const subcategory = await createSubcategory(merchantId, req.params.id, req.body);
        res.status(201).json({ ok: true, data: subcategory });
      } catch (err) {
        next(err);
      }
    },
  );

  router.patch(
    "/catalog/subcategories/:id",
    authenticate,
    authorize({ action: "CATEGORY_WRITE", merchantScoped: true }),
    validate("body", subcategoryUpdateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const subcategory = await updateSubcategory(merchantId, req.params.id, req.body);
        res.json({ ok: true, data: subcategory });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    "/catalog/subcategories/:id",
    authenticate,
    authorize({ action: "CATEGORY_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        await deleteSubcategory(merchantId, req.params.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  // ─────────────────────────────────────────────────────────────
  // Products
  // ─────────────────────────────────────────────────────────────

  router.get(
    "/catalog/products",
    authenticate,
    authorize({ action: "CATALOG_READ", merchantScoped: true }),
    validate("query", productQuerySchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const paginated = await listProducts(merchantId, req.query as any);
        res.json({ ok: true, ...paginated });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    "/catalog/products",
    authenticate,
    authorize({ action: "CATALOG_WRITE", merchantScoped: true }),
    validate("body", productCreateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId, storeId } = tenant(req);
        const product = await createProduct(merchantId, storeId, req.body);
        res.status(201).json({ ok: true, data: product });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    "/catalog/products/:id",
    authenticate,
    authorize({ action: "CATALOG_READ", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const product = await getProduct(merchantId, req.params.id);
        res.json({ ok: true, data: product });
      } catch (err) {
        next(err);
      }
    },
  );

  router.patch(
    "/catalog/products/:id",
    authenticate,
    authorize({ action: "CATALOG_WRITE", merchantScoped: true }),
    validate("body", productUpdateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const product = await updateProduct(merchantId, req.params.id, req.body);
        res.json({ ok: true, data: product });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    "/catalog/products/:id/publish",
    authenticate,
    authorize({ action: "CATALOG_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const product = await setPublishStatus(merchantId, req.params.id, true);
        res.json({ ok: true, data: product });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    "/catalog/products/:id/unpublish",
    authenticate,
    authorize({ action: "CATALOG_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const product = await setPublishStatus(merchantId, req.params.id, false);
        res.json({ ok: true, data: product });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    "/catalog/products/:id",
    authenticate,
    authorize({ action: "CATALOG_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        await archiveProduct(merchantId, req.params.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
