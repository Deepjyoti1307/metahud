import { z } from "zod";

/**
 * Product + import row contracts.
 *
 * Import rules (PRD FR-IMP / business rules):
 *  - sku: required, normalized (trim + case-fold) for the upsert key.
 *  - name / category / subcategory: required, non-empty.
 *  - price: optional in file, but if present must be a number >= 0 (Decimal).
 *  - stock: optional in file, but if present must be an integer >= 0.
 *  - stock === 0 renders "Out of stock" on the public page.
 */

export const productStatusEnum = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const mediaTypeEnum = z.enum(["IMAGE", "VIDEO", "MODEL"]);

export const productCreateSchema = z.object({
  name: z.string().trim().min(1).max(300),
  sku: z.string().trim().min(1).max(120),
  categoryId: z.string().uuid(),
  subcategoryId: z.string().uuid().optional(),
  description: z.string().max(5000).optional(),
  price: z.number().nonnegative().optional(),
  stock: z.number().int().nonnegative().optional(),
  status: productStatusEnum.optional(),
});
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

export const productUpdateSchema = productCreateSchema.partial();
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(25),
  search: z.string().trim().optional(),
  categoryId: z.string().uuid().optional(),
  subcategoryId: z.string().uuid().optional(),
  stock: z.enum(["ALL", "IN_STOCK", "OUT_OF_STOCK"]).default("ALL"),
  status: z.enum(["ALL", "DRAFT", "PUBLISHED", "ARCHIVED"]).default("ALL"),
  sortBy: z.enum(["name", "price", "stock", "updatedAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ProductQueryInput = z.infer<typeof productQuerySchema>;

export const publicProductQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(24),
  search: z.string().trim().optional(),
  categorySlug: z.string().trim().optional(),
  subcategorySlug: z.string().trim().optional(),
  sortBy: z.enum(["name", "price", "updatedAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type PublicProductQueryInput = z.infer<typeof publicProductQuerySchema>;

/**
 * A single row of a CSV/XLSX import file. All values arrive as strings from
 * the parser; this schema encodes the *per-row* validation. A row failing
 * here is rejected (with row number + reason) while valid sibling rows still
 * process — partial import, never a whole-file abort.
 */
export const importRowSchema = z.object({
  sku: z.string().trim().min(1, "SKU is required").max(120),
  name: z.string().trim().min(1, "Name is required"),
  category: z.string().trim().min(1, "Category is required"),
  subcategory: z.string().trim().min(1, "Subcategory is required"),
  // Price is optional; if present must parse to a number >= 0.
  price: z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined || v === "") return undefined;
      const n = Number(v);
      if (Number.isNaN(n)) {
        ctx.addIssue({ code: "custom", message: `Price "${v}" is not a number` });
        return z.NEVER;
      }
      if (n < 0) {
        ctx.addIssue({ code: "custom", message: `Price "${v}" must be >= 0` });
        return z.NEVER;
      }
      return n;
    }),
  // Stock is optional; if present must be an integer >= 0.
  stock: z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined || v === "") return undefined;
      const n = Number(v);
      if (Number.isNaN(n) || !Number.isInteger(n)) {
        ctx.addIssue({ code: "custom", message: `Stock "${v}" must be an integer >= 0` });
        return z.NEVER;
      }
      if (n < 0) {
        ctx.addIssue({ code: "custom", message: `Stock "${v}" must be >= 0` });
        return z.NEVER;
      }
      return n;
    }),
});
export type ImportRow = z.infer<typeof importRowSchema>;

/** Expected import file headers, in any order (column order is tolerated). */
export const REQUIRED_IMPORT_HEADERS = [
  "sku",
  "name",
  "category",
  "subcategory",
  "price",
  "stock",
] as const;
