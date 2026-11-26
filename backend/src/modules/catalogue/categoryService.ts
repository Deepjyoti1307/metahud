import type {
  CategoryCreateInput,
  CategoryUpdateInput,
  SubcategoryCreateInput,
  SubcategoryUpdateInput,
  CategoryDTO,
  SubcategoryDTO,
} from "@aroma/shared";
import { prisma } from "../../lib/prisma";
import { ConflictError, NotFoundError } from "../../lib/errors";

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

export async function listCategories(merchantId: string): Promise<CategoryDTO[]> {
  const categories = await prisma.category.findMany({
    where: { merchantId },
    include: {
      subcategories: {
        orderBy: { createdAt: "asc" },
        include: {
          _count: {
            select: { products: { where: { status: { not: "ARCHIVED" } } } },
          },
        },
      },
      _count: {
        select: { products: { where: { status: { not: "ARCHIVED" } } } },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return categories.map((c) => ({
    id: c.id,
    merchantId: c.merchantId,
    name: c.name,
    slug: c.slug,
    sortOrder: c.sortOrder,
    createdAt: c.createdAt.toISOString(),
    productCount: c._count.products,
    subcategories: c.subcategories.map((sc) => ({
      id: sc.id,
      merchantId: sc.merchantId,
      categoryId: sc.categoryId,
      name: sc.name,
      slug: sc.slug,
      createdAt: sc.createdAt.toISOString(),
      productCount: sc._count.products,
    })),
  }));
}

export async function createCategory(
  merchantId: string,
  input: CategoryCreateInput,
): Promise<CategoryDTO> {
  let baseSlug = slugify(input.name);
  let slug = baseSlug;
  let counter = 1;

  // Ensure unique slug for merchant
  while (await prisma.category.findUnique({ where: { merchantId_slug: { merchantId, slug } } })) {
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  const category = await prisma.category.create({
    data: {
      merchantId,
      name: input.name,
      slug,
      sortOrder: input.sortOrder ?? 0,
    },
  });

  return {
    id: category.id,
    merchantId: category.merchantId,
    name: category.name,
    slug: category.slug,
    sortOrder: category.sortOrder,
    createdAt: category.createdAt.toISOString(),
    subcategories: [],
    productCount: 0,
  };
}

export async function updateCategory(
  merchantId: string,
  categoryId: string,
  input: CategoryUpdateInput,
): Promise<CategoryDTO> {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, merchantId },
  });

  if (!existing) {
    throw new NotFoundError("Category not found");
  }

  let slug = existing.slug;
  if (input.name && input.name !== existing.name) {
    let baseSlug = slugify(input.name);
    slug = baseSlug;
    let counter = 1;
    while (
      (await prisma.category.findFirst({
        where: { merchantId, slug, id: { not: categoryId } },
      }))
    ) {
      counter++;
      slug = `${baseSlug}-${counter}`;
    }
  }

  const updated = await prisma.category.update({
    where: { id: categoryId },
    data: {
      name: input.name ?? existing.name,
      slug,
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : existing.sortOrder,
    },
    include: {
      subcategories: true,
      _count: {
        select: { products: { where: { status: { not: "ARCHIVED" } } } },
      },
    },
  });

  return {
    id: updated.id,
    merchantId: updated.merchantId,
    name: updated.name,
    slug: updated.slug,
    sortOrder: updated.sortOrder,
    createdAt: updated.createdAt.toISOString(),
    productCount: updated._count.products,
    subcategories: updated.subcategories.map((sc) => ({
      id: sc.id,
      merchantId: sc.merchantId,
      categoryId: sc.categoryId,
      name: sc.name,
      slug: sc.slug,
      createdAt: sc.createdAt.toISOString(),
    })),
  };
}

export async function deleteCategory(merchantId: string, categoryId: string): Promise<void> {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, merchantId },
    include: {
      _count: {
        select: { products: { where: { status: { not: "ARCHIVED" } } } },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError("Category not found");
  }

  if (existing._count.products > 0) {
    throw new ConflictError(
      `Cannot delete category containing ${existing._count.products} active product(s). Reassign or archive them first.`,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.subcategory.deleteMany({ where: { categoryId } });
    await tx.category.delete({ where: { id: categoryId } });
  });
}

export async function createSubcategory(
  merchantId: string,
  categoryId: string,
  input: SubcategoryCreateInput,
): Promise<SubcategoryDTO> {
  const parent = await prisma.category.findFirst({
    where: { id: categoryId, merchantId },
  });

  if (!parent) {
    throw new NotFoundError("Parent category not found");
  }

  let baseSlug = slugify(input.name);
  let slug = baseSlug;
  let counter = 1;

  while (
    await prisma.subcategory.findUnique({
      where: { categoryId_slug: { categoryId, slug } },
    })
  ) {
    counter++;
    slug = `${baseSlug}-${counter}`;
  }

  const subcategory = await prisma.subcategory.create({
    data: {
      merchantId,
      categoryId,
      name: input.name,
      slug,
    },
  });

  return {
    id: subcategory.id,
    merchantId: subcategory.merchantId,
    categoryId: subcategory.categoryId,
    name: subcategory.name,
    slug: subcategory.slug,
    createdAt: subcategory.createdAt.toISOString(),
    productCount: 0,
  };
}

export async function updateSubcategory(
  merchantId: string,
  subcategoryId: string,
  input: SubcategoryUpdateInput,
): Promise<SubcategoryDTO> {
  const existing = await prisma.subcategory.findFirst({
    where: { id: subcategoryId, merchantId },
  });

  if (!existing) {
    throw new NotFoundError("Subcategory not found");
  }

  let slug = existing.slug;
  if (input.name && input.name !== existing.name) {
    let baseSlug = slugify(input.name);
    slug = baseSlug;
    let counter = 1;
    while (
      await prisma.subcategory.findFirst({
        where: {
          categoryId: existing.categoryId,
          slug,
          id: { not: subcategoryId },
        },
      })
    ) {
      counter++;
      slug = `${baseSlug}-${counter}`;
    }
  }

  const updated = await prisma.subcategory.update({
    where: { id: subcategoryId },
    data: {
      name: input.name ?? existing.name,
      slug,
    },
  });

  return {
    id: updated.id,
    merchantId: updated.merchantId,
    categoryId: updated.categoryId,
    name: updated.name,
    slug: updated.slug,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function deleteSubcategory(
  merchantId: string,
  subcategoryId: string,
): Promise<void> {
  const existing = await prisma.subcategory.findFirst({
    where: { id: subcategoryId, merchantId },
    include: {
      _count: {
        select: { products: { where: { status: { not: "ARCHIVED" } } } },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError("Subcategory not found");
  }

  if (existing._count.products > 0) {
    throw new ConflictError(
      `Cannot delete subcategory containing ${existing._count.products} active product(s). Reassign or archive them first.`,
    );
  }

  await prisma.subcategory.delete({
    where: { id: subcategoryId },
  });
}
