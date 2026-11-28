import { prisma } from "../../lib/prisma";
import { NotFoundError, ValidationError } from "../../lib/errors";
import type { FeedbackDTO } from "@aroma/shared";

export async function createStoreFeedback(
  slug: string,
  payload: { name?: string; phone?: string; message: string; productId?: string },
): Promise<{ id: string; createdAt: string }> {
  if (!payload.message || payload.message.trim().length < 3) {
    throw new ValidationError("Message must be at least 3 characters long");
  }

  const store = await prisma.store.findUnique({
    where: { slug },
    include: { merchant: true },
  });

  if (!store || store.merchant.status === "SUSPENDED") {
    throw new NotFoundError("Store not found");
  }

  if (payload.productId) {
    const product = await prisma.product.findFirst({
      where: { id: payload.productId, storeId: store.id },
    });
    if (!product) {
      throw new ValidationError("Referenced product not found in this store");
    }
  }

  const feedback = await prisma.feedback.create({
    data: {
      storeId: store.id,
      merchantId: store.merchantId,
      productId: payload.productId || null,
      name: payload.name ? payload.name.trim() : null,
      phone: payload.phone ? payload.phone.trim() : null,
      message: payload.message.trim(),
    },
  });

  return {
    id: feedback.id,
    createdAt: feedback.createdAt.toISOString(),
  };
}

export async function listMerchantFeedback(merchantId: string): Promise<FeedbackDTO[]> {
  const items = await prisma.feedback.findMany({
    where: { merchantId },
    orderBy: { createdAt: "desc" },
  });

  // Collect product IDs to batch resolve product names
  const productIds = items
    .map((f) => f.productId)
    .filter((id): id is string => Boolean(id));

  const products = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true },
      })
    : [];

  const productMap = new Map(products.map((p) => [p.id, p.name]));

  return items.map((f) => ({
    id: f.id,
    storeId: f.storeId,
    merchantId: f.merchantId,
    productId: f.productId,
    productName: f.productId ? productMap.get(f.productId) ?? null : null,
    name: f.name,
    phone: f.phone,
    message: f.message,
    createdAt: f.createdAt.toISOString(),
  }));
}
