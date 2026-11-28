import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { prisma } from "../../lib/prisma";
import { NotFoundError, ForbiddenError, ValidationError } from "../../lib/errors";
import { resolveEntitlements } from "@aroma/shared";
import type { ProductMediaDTO } from "@aroma/shared";

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export async function uploadProductMedia(
  merchantId: string,
  productId: string,
  file: Express.Multer.File,
  altText?: string,
): Promise<ProductMediaDTO> {
  // 1. Verify product belongs to merchant
  const product = await prisma.product.findFirst({
    where: { id: productId, merchantId },
    include: { media: true },
  });

  if (!product) {
    throw new NotFoundError("Product not found");
  }

  // 2. Check plan entitlement limits
  const subscription = await prisma.subscription.findUnique({
    where: { merchantId },
    include: { plan: true },
  });

  const limits = (subscription?.plan?.limitsJson as any) || {};
  const maxPhotos = limits.photosPerProduct ?? 2; // Default 2 photos for Starter
  const currentCount = product.media.length;

  if (currentCount >= maxPhotos) {
    throw new ForbiddenError(
      `Plan photo limit reached (${currentCount}/${maxPhotos}). Upgrade your plan to add more photos.`,
    );
  }

  // 3. Save file locally
  const ext = path.extname(file.originalname) || ".jpg";
  const storageKey = `media_${randomUUID()}${ext}`;
  const filePath = path.join(UPLOADS_DIR, storageKey);

  fs.writeFileSync(filePath, file.buffer);

  // 4. Save metadata to DB
  const nextSortOrder = currentCount;
  const media = await prisma.productMedia.create({
    data: {
      merchantId,
      productId,
      type: "IMAGE",
      storageKey,
      mimeType: file.mimetype,
      size: file.size,
      altText: altText || file.originalname,
      sortOrder: nextSortOrder,
    },
  });

  return {
    id: media.id,
    productId: media.productId,
    merchantId: media.merchantId,
    type: media.type,
    storageKey: media.storageKey,
    url: `/api/media/${media.storageKey}`,
    mimeType: media.mimeType,
    size: media.size,
    altText: media.altText,
    sortOrder: media.sortOrder,
    createdAt: media.createdAt.toISOString(),
  };
}

export async function reorderProductMedia(
  merchantId: string,
  productId: string,
  orderedMediaIds: string[],
): Promise<ProductMediaDTO[]> {
  const product = await prisma.product.findFirst({
    where: { id: productId, merchantId },
  });

  if (!product) throw new NotFoundError("Product not found");

  await prisma.$transaction(
    orderedMediaIds.map((id, index) =>
      prisma.productMedia.updateMany({
        where: { id, productId, merchantId },
        data: { sortOrder: index },
      }),
    ),
  );

  const updated = await prisma.productMedia.findMany({
    where: { productId, merchantId },
    orderBy: { sortOrder: "asc" },
  });

  return updated.map((m) => ({
    id: m.id,
    productId: m.productId,
    merchantId: m.merchantId,
    type: m.type,
    storageKey: m.storageKey,
    url: `/api/media/${m.storageKey}`,
    mimeType: m.mimeType,
    size: m.size,
    altText: m.altText,
    sortOrder: m.sortOrder,
    createdAt: m.createdAt.toISOString(),
  }));
}

export async function deleteProductMedia(
  merchantId: string,
  productId: string,
  mediaId: string,
): Promise<void> {
  const media = await prisma.productMedia.findFirst({
    where: { id: mediaId, productId, merchantId },
  });

  if (!media) throw new NotFoundError("Media item not found");

  await prisma.productMedia.delete({
    where: { id: mediaId },
  });

  // Remove local file
  const filePath = path.join(UPLOADS_DIR, media.storageKey);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (e) {
      console.warn("Could not delete physical media file:", e);
    }
  }
}

export function getMediaFilePath(storageKey: string): { filePath: string; exists: boolean } {
  // Prevent directory traversal
  const sanitized = path.basename(storageKey);
  const filePath = path.join(UPLOADS_DIR, sanitized);
  return { filePath, exists: fs.existsSync(filePath) };
}
