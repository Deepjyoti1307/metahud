import { z } from "zod";

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(120),
  sortOrder: z.number().int().default(0),
});
export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  sortOrder: z.number().int().optional(),
});
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;

export const subcategoryCreateSchema = z.object({
  name: z.string().trim().min(1, "Subcategory name is required").max(120),
});
export type SubcategoryCreateInput = z.infer<typeof subcategoryCreateSchema>;

export const subcategoryUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
});
export type SubcategoryUpdateInput = z.infer<typeof subcategoryUpdateSchema>;
