import {
  type PublicProductQueryInput,
  type PublicStoreDTO,
  type PublicCategoryDTO,
  type PublicProductDTO,
  type Paginated,
  normalizeSku,
} from "@aroma/shared";
import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../lib/errors";

export async function getStoreBySlug(slug: string): Promise<PublicStoreDTO> {
  const store = await prisma.store.findUnique({
    where: { slug },
    include: {
      themes: { select: { publishedJson: true } },
      merchant: { select: { status: true } },
    },
  });

  if (!store || store.merchant.status === "SUSPENDED") {
    throw new NotFoundError("Store not found");
  }

  return {
    name: store.name,
    slug: store.slug,
    publishedAt: store.publishedAt ? store.publishedAt.toISOString() : null,
    theme: store.themes[0]?.publishedJson ?? null,
  };
}

export async function getStoreCategories(slug: string): Promise<PublicCategoryDTO[]> {
  const store = await prisma.store.findUnique({
    where: { slug },
    select: { id: true, merchantId: true, merchant: { select: { status: true } } },
  });

  if (!store || store.merchant.status === "SUSPENDED") {
    throw new NotFoundError("Store not found");
  }

  const categories = await prisma.category.findMany({
    where: { merchantId: store.merchantId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      subcategories: {
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, slug: true },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    subcategories: c.subcategories.map((sc) => ({
      id: sc.id,
      name: sc.name,
      slug: sc.slug,
    })),
  }));
}

export async function listStoreProducts(
  slug: string,
  query: PublicProductQueryInput,
): Promise<Paginated<PublicProductDTO>> {
  const store = await prisma.store.findUnique({
    where: { slug },
    select: { id: true, merchantId: true, merchant: { select: { status: true } } },
  });

  if (!store || store.merchant.status === "SUSPENDED") {
    throw new NotFoundError("Store not found");
  }

  const where: any = {
    storeId: store.id,
    status: "PUBLISHED", // Critical security invariant: never expose drafts or archives publicly
  };

  if (query.categorySlug) {
    const category = await prisma.category.findUnique({
      where: {
        merchantId_slug: {
          merchantId: store.merchantId,
          slug: query.categorySlug,
        },
      },
      select: { id: true },
    });
    if (!category) {
      return {
        items: [],
        page: query.page,
        pageSize: query.pageSize,
        total: 0,
        totalPages: 1,
      };
    }
    where.categoryId = category.id;
  }

  if (query.subcategorySlug) {
    const subcategory = await prisma.subcategory.findFirst({
      where: {
        merchantId: store.merchantId,
        slug: query.subcategorySlug,
      },
      select: { id: true },
    });
    if (!subcategory) {
      return {
        items: [],
        page: query.page,
        pageSize: query.pageSize,
        total: 0,
        totalPages: 1,
      };
    }
    where.subcategoryId = subcategory.id;
  }

  if (query.search) {
    const rawSearch = query.search.trim();
    const normalizedSearch = normalizeSku(rawSearch);
    where.OR = [
      { name: { contains: rawSearch, mode: "insensitive" } },
      { skuNormalized: { contains: normalizedSearch } },
    ];
  }

  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 24;
  const skip = (page - 1) * pageSize;

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { [query.sortBy]: query.sortOrder },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        media: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            type: true,
            storageKey: true,
            altText: true,
            sortOrder: true,
          },
        },
      },
    }),
  ]);

  const items: PublicProductDTO[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    description: p.description,
    price: p.price ? p.price.toString() : null,
    stock: p.stock,
    outOfStock: p.stock <= 0,
    category: p.category,
    subcategory: p.subcategory,
    media: p.media.map((m) => ({
      id: m.id,
      type: m.type,
      url: `/api/media/${m.storageKey}`, // Safe relative media URL
      altText: m.altText,
      sortOrder: m.sortOrder,
    })),
  }));

  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize) || 1,
  };
}

export async function getStoreProduct(
  slug: string,
  productSlug: string,
): Promise<PublicProductDTO> {
  const store = await prisma.store.findUnique({
    where: { slug },
    select: { id: true, merchantId: true, merchant: { select: { status: true } } },
  });

  if (!store || store.merchant.status === "SUSPENDED") {
    throw new NotFoundError("Store not found");
  }

  const p = await prisma.product.findFirst({
    where: {
      storeId: store.id,
      slug: productSlug,
      status: "PUBLISHED", // Published only
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      media: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          type: true,
          storageKey: true,
          altText: true,
          sortOrder: true,
        },
      },
    },
  });

  if (!p) {
    throw new NotFoundError("Product not found");
  }

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    description: p.description,
    price: p.price ? p.price.toString() : null,
    stock: p.stock,
    outOfStock: p.stock <= 0,
    category: p.category,
    subcategory: p.subcategory,
    media: p.media.map((m) => ({
      id: m.id,
      type: m.type,
      url: `/api/media/${m.storageKey}`,
      altText: m.altText,
      sortOrder: m.sortOrder,
    })),
  };
}
