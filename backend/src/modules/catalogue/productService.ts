import {
  type ProductCreateInput,
  type ProductUpdateInput,
  type ProductQueryInput,
  type ProductDTO,
  type Paginated,
  normalizeSku,
} from "@aroma/shared";
import { prisma } from "../../lib/prisma";
import { ConflictError, NotFoundError, ValidationError } from "../../lib/errors";

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

export async function listProducts(
  merchantId: string,
  query: ProductQueryInput,
): Promise<Paginated<ProductDTO>> {
  const where: any = { merchantId };

  if (query.status && query.status !== "ALL") {
    where.status = query.status;
  } else if (!query.status || query.status === "ALL") {
    // By default, exclude archived products from active view
    where.status = { not: "ARCHIVED" };
  }

  if (query.categoryId) {
    where.categoryId = query.categoryId;
  }

  if (query.subcategoryId) {
    where.subcategoryId = query.subcategoryId;
  }

  if (query.stock === "IN_STOCK") {
    where.stock = { gt: 0 };
  } else if (query.stock === "OUT_OF_STOCK") {
    where.stock = { lte: 0 };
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
  const pageSize = query.pageSize ?? 25;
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
        _count: { select: { media: true } },
      },
    }),
  ]);

  const items: ProductDTO[] = products.map((p) => ({
    id: p.id,
    merchantId: p.merchantId,
    storeId: p.storeId,
    sku: p.sku,
    skuNormalized: p.skuNormalized,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price ? p.price.toString() : null,
    stock: p.stock,
    status: p.status,
    categoryId: p.categoryId,
    subcategoryId: p.subcategoryId,
    category: p.category,
    subcategory: p.subcategory,
    mediaCount: p._count.media,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize) || 1,
  };
}

export async function getProduct(
  merchantId: string,
  productId: string,
): Promise<ProductDTO> {
  const p = await prisma.product.findFirst({
    where: { id: productId, merchantId },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      _count: { select: { media: true } },
    },
  });

  if (!p) {
    throw new NotFoundError("Product not found");
  }

  return {
    id: p.id,
    merchantId: p.merchantId,
    storeId: p.storeId,
    sku: p.sku,
    skuNormalized: p.skuNormalized,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price ? p.price.toString() : null,
    stock: p.stock,
    status: p.status,
    categoryId: p.categoryId,
    subcategoryId: p.subcategoryId,
    category: p.category,
    subcategory: p.subcategory,
    mediaCount: p._count.media,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function createProduct(
  merchantId: string,
  storeId: string,
  input: ProductCreateInput,
): Promise<ProductDTO> {
  const skuNormalized = normalizeSku(input.sku);
  if (!skuNormalized) {
    throw new ValidationError("SKU cannot be empty");
  }

  // Tenant-scoped uniqueness check
  const duplicate = await prisma.product.findUnique({
    where: {
      merchantId_skuNormalized: {
        merchantId,
        skuNormalized,
      },
    },
  });

  if (duplicate) {
    throw new ConflictError(`A product with SKU "${input.sku}" already exists in your store`);
  }

  // Verify category belongs to merchant
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, merchantId },
  });
  if (!category) {
    throw new NotFoundError("Selected category does not exist in your store");
  }

  if (input.subcategoryId) {
    const subcategory = await prisma.subcategory.findFirst({
      where: {
        id: input.subcategoryId,
        categoryId: input.categoryId,
        merchantId,
      },
    });
    if (!subcategory) {
      throw new NotFoundError("Selected subcategory does not exist under this category");
    }
  }

  // Generate deterministic slug
  const baseSlug = slugify(input.name);
  let slug = `${baseSlug}-${skuNormalized}`;

  const product = await prisma.product.create({
    data: {
      merchantId,
      storeId,
      categoryId: input.categoryId,
      subcategoryId: input.subcategoryId ?? null,
      sku: input.sku.trim(),
      skuNormalized,
      name: input.name.trim(),
      slug,
      description: input.description ?? null,
      price: input.price !== undefined ? input.price : null,
      stock: input.stock ?? 0,
      status: input.status ?? "DRAFT",
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
    },
  });

  return {
    id: product.id,
    merchantId: product.merchantId,
    storeId: product.storeId,
    sku: product.sku,
    skuNormalized: product.skuNormalized,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price ? product.price.toString() : null,
    stock: product.stock,
    status: product.status,
    categoryId: product.categoryId,
    subcategoryId: product.subcategoryId,
    category: product.category,
    subcategory: product.subcategory,
    mediaCount: 0,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export async function updateProduct(
  merchantId: string,
  productId: string,
  input: ProductUpdateInput,
): Promise<ProductDTO> {
  const existing = await prisma.product.findFirst({
    where: { id: productId, merchantId },
  });

  if (!existing) {
    throw new NotFoundError("Product not found");
  }

  let sku = existing.sku;
  let skuNormalized = existing.skuNormalized;

  if (input.sku !== undefined) {
    const nextNormalized = normalizeSku(input.sku);
    if (!nextNormalized) {
      throw new ValidationError("SKU cannot be empty");
    }

    if (nextNormalized !== existing.skuNormalized) {
      const conflict = await prisma.product.findUnique({
        where: {
          merchantId_skuNormalized: {
            merchantId,
            skuNormalized: nextNormalized,
          },
        },
      });
      if (conflict && conflict.id !== productId) {
        throw new ConflictError(`A product with SKU "${input.sku}" already exists in your store`);
      }
      sku = input.sku.trim();
      skuNormalized = nextNormalized;
    }
  }

  const categoryId = input.categoryId ?? existing.categoryId;
  if (input.categoryId && input.categoryId !== existing.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, merchantId },
    });
    if (!category) {
      throw new NotFoundError("Selected category does not exist in your store");
    }
  }

  let subcategoryId = existing.subcategoryId;
  if (input.subcategoryId !== undefined) {
    if (input.subcategoryId === null) {
      subcategoryId = null;
    } else {
      const subcategory = await prisma.subcategory.findFirst({
        where: {
          id: input.subcategoryId,
          categoryId,
          merchantId,
        },
      });
      if (!subcategory) {
        throw new NotFoundError("Selected subcategory does not exist under this category");
      }
      subcategoryId = input.subcategoryId;
    }
  }

  const name = input.name ? input.name.trim() : existing.name;
  let slug = existing.slug;
  if (name !== existing.name || skuNormalized !== existing.skuNormalized) {
    slug = `${slugify(name)}-${skuNormalized}`;
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      name,
      slug,
      sku,
      skuNormalized,
      categoryId,
      subcategoryId,
      description: input.description !== undefined ? input.description : existing.description,
      price: input.price !== undefined ? input.price : existing.price,
      stock: input.stock !== undefined ? input.stock : existing.stock,
      status: input.status ?? existing.status,
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      _count: { select: { media: true } },
    },
  });

  return {
    id: updated.id,
    merchantId: updated.merchantId,
    storeId: updated.storeId,
    sku: updated.sku,
    skuNormalized: updated.skuNormalized,
    name: updated.name,
    slug: updated.slug,
    description: updated.description,
    price: updated.price ? updated.price.toString() : null,
    stock: updated.stock,
    status: updated.status,
    categoryId: updated.categoryId,
    subcategoryId: updated.subcategoryId,
    category: updated.category,
    subcategory: updated.subcategory,
    mediaCount: updated._count.media,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function setPublishStatus(
  merchantId: string,
  productId: string,
  publish: boolean,
): Promise<ProductDTO> {
  const existing = await prisma.product.findFirst({
    where: { id: productId, merchantId },
  });

  if (!existing) {
    throw new NotFoundError("Product not found");
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: { status: publish ? "PUBLISHED" : "DRAFT" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      _count: { select: { media: true } },
    },
  });

  return {
    id: updated.id,
    merchantId: updated.merchantId,
    storeId: updated.storeId,
    sku: updated.sku,
    skuNormalized: updated.skuNormalized,
    name: updated.name,
    slug: updated.slug,
    description: updated.description,
    price: updated.price ? updated.price.toString() : null,
    stock: updated.stock,
    status: updated.status,
    categoryId: updated.categoryId,
    subcategoryId: updated.subcategoryId,
    category: updated.category,
    subcategory: updated.subcategory,
    mediaCount: updated._count.media,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function archiveProduct(
  merchantId: string,
  productId: string,
): Promise<void> {
  const existing = await prisma.product.findFirst({
    where: { id: productId, merchantId },
  });

  if (!existing) {
    throw new NotFoundError("Product not found");
  }

  await prisma.product.update({
    where: { id: productId },
    data: { status: "ARCHIVED" },
  });
}
