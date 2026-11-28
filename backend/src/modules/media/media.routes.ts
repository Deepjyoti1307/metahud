import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { authenticate } from "../../middleware/authenticate";
import { authorize, tenant } from "../../middleware/authorize";
import {
  uploadProductMedia,
  reorderProductMedia,
  deleteProductMedia,
  getMediaFilePath,
} from "./mediaService";
import { ValidationError, NotFoundError } from "../../lib/errors";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB image limit
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ValidationError(`Unsupported media type ${file.mimetype}. Use JPEG, PNG, or WebP.`));
    }
  },
});

export function mediaRouter(): Router {
  const router = Router();

  // 1. Public file streaming endpoint (no auth needed so storefront can load images)
  router.get("/media/:storageKey", (req: Request, res: Response, next: NextFunction) => {
    try {
      const { filePath, exists } = getMediaFilePath(req.params.storageKey);
      if (!exists) {
        throw new NotFoundError("Media file not found");
      }
      res.sendFile(filePath);
    } catch (err) {
      next(err);
    }
  });

  // All management endpoints require auth & MEDIA_WRITE
  router.post(
    "/catalog/products/:id/media",
    authenticate,
    authorize({ action: "MEDIA_WRITE", merchantScoped: true }),
    upload.single("file"),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!req.file) throw new ValidationError("Missing image file (field 'file')");
        const { merchantId } = tenant(req);
        const altText = req.body.altText;
        const media = await uploadProductMedia(merchantId, req.params.id, req.file, altText);
        res.json({ ok: true, data: media });
      } catch (err) {
        next(err);
      }
    },
  );

  router.patch(
    "/catalog/products/:id/media/reorder",
    authenticate,
    authorize({ action: "MEDIA_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        const { orderedMediaIds } = req.body;
        if (!Array.isArray(orderedMediaIds)) {
          throw new ValidationError("orderedMediaIds must be an array of IDs");
        }
        const updated = await reorderProductMedia(merchantId, req.params.id, orderedMediaIds);
        res.json({ ok: true, data: updated });
      } catch (err) {
        next(err);
      }
    },
  );

  router.delete(
    "/catalog/products/:id/media/:mediaId",
    authenticate,
    authorize({ action: "MEDIA_WRITE", merchantScoped: true }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { merchantId } = tenant(req);
        await deleteProductMedia(merchantId, req.params.id, req.params.mediaId);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
