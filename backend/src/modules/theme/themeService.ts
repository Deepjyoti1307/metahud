import type { ThemeConfigInput, ThemeDTO } from "@aroma/shared";
import { themeConfigSchema } from "@aroma/shared";
import { Prisma } from "@prisma/client";
import { prisma, withPrismaRetry } from "../../lib/prisma";
import { NotFoundError, ValidationError } from "../../lib/errors";

const DEFAULT_THEME_CONFIG: ThemeConfigInput = {
  primaryColor: "#4D2F87",
  accentColor: "#C084FC",
  fontFamily: "sans",
  bannerText: "",
  announcement: "",
  gridColumns: 4,
  density: "comfortable",
};

/**
 * Get or initialize the merchant's theme.
 */
export async function getThemeDraft(merchantId: string): Promise<ThemeDTO> {
  let theme = await prisma.theme.findFirst({
    where: { merchantId },
  });

  if (!theme) {
    const store = await prisma.store.findUnique({ where: { merchantId } });
    if (!store) throw new NotFoundError("Store not found for this merchant");

    theme = await withPrismaRetry(() =>
      prisma.theme.create({
        data: {
          storeId: store.id,
          merchantId,
          draftJson: DEFAULT_THEME_CONFIG as any,
          publishedJson: Prisma.DbNull,
          version: 0,
        },
      }),
    );
  }

  return {
    id: theme.id,
    storeId: theme.storeId,
    merchantId: theme.merchantId,
    draft: theme.draftJson as any,
    published: theme.publishedJson as any,
    publishedAt: theme.publishedAt ? theme.publishedAt.toISOString() : null,
    version: theme.version,
    updatedAt: theme.updatedAt.toISOString(),
  };
}

/**
 * Save draft settings without publishing.
 * CRITICAL INVARIANT: publishedJson is completely untouched.
 */
export async function saveThemeDraft(
  merchantId: string,
  rawDraft: unknown,
): Promise<ThemeDTO> {
  const parsed = themeConfigSchema.safeParse(rawDraft);
  if (!parsed.success) {
    throw new ValidationError("Invalid theme settings", parsed.error.format());
  }

  const store = await prisma.store.findUnique({ where: { merchantId } });
  if (!store) throw new NotFoundError("Store not found for this merchant");

  const theme = await withPrismaRetry(() =>
    prisma.theme.upsert({
      where: { storeId: store.id },
      create: {
        storeId: store.id,
        merchantId,
        draftJson: parsed.data as any,
        publishedJson: Prisma.DbNull,
        version: 0,
      },
      update: {
        draftJson: parsed.data as any,
        // publishedJson NOT updated — stays draft only!
      },
    }),
  );

  return {
    id: theme.id,
    storeId: theme.storeId,
    merchantId: theme.merchantId,
    draft: theme.draftJson as any,
    published: theme.publishedJson as any,
    publishedAt: theme.publishedAt ? theme.publishedAt.toISOString() : null,
    version: theme.version,
    updatedAt: theme.updatedAt.toISOString(),
  };
}

/**
 * Publish theme: promote draftJson -> publishedJson, increment version, record publishedAt.
 */
export async function publishTheme(merchantId: string): Promise<ThemeDTO> {
  const theme = await prisma.theme.findFirst({
    where: { merchantId },
  });

  if (!theme) {
    throw new NotFoundError("No theme found to publish");
  }

  const updated = await withPrismaRetry(() =>
    prisma.theme.update({
      where: { id: theme.id },
      data: {
        publishedJson: theme.draftJson as any,
        publishedAt: new Date(),
        version: { increment: 1 },
      },
    }),
  );

  return {
    id: updated.id,
    storeId: updated.storeId,
    merchantId: updated.merchantId,
    draft: updated.draftJson as any,
    published: updated.publishedJson as any,
    publishedAt: updated.publishedAt ? updated.publishedAt.toISOString() : null,
    version: updated.version,
    updatedAt: updated.updatedAt.toISOString(),
  };
}
