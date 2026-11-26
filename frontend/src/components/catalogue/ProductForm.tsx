"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Input,
  Label,
  Textarea,
  Select,
  Button,
  Card,
  Badge,
} from "@/components/ui";
import type { CategoryDTO, ProductDTO, ProductCreateInput } from "@aroma/shared";

interface ProductFormProps {
  initialData?: ProductDTO | null;
  categories: CategoryDTO[];
  onSubmit: (data: ProductCreateInput) => Promise<void>;
  isSubmitting?: boolean;
}

export function ProductForm({
  initialData,
  categories,
  onSubmit,
  isSubmitting = false,
}: ProductFormProps) {
  const router = useRouter();

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [sku, setSku] = React.useState(initialData?.sku ?? "");
  const [description, setDescription] = React.useState(initialData?.description ?? "");
  const [price, setPrice] = React.useState(initialData?.price ?? "");
  const [stock, setStock] = React.useState(initialData?.stock?.toString() ?? "0");
  const [categoryId, setCategoryId] = React.useState(initialData?.categoryId ?? categories[0]?.id ?? "");
  const [subcategoryId, setSubcategoryId] = React.useState(initialData?.subcategoryId ?? "");
  const [status, setStatus] = React.useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">(
    initialData?.status ?? "DRAFT",
  );
  const [error, setError] = React.useState<string | null>(null);

  // Filter subcategories for the selected category
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const subcategories = selectedCategory?.subcategories ?? [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Product name is required");
      return;
    }
    if (!sku.trim()) {
      setError("Product SKU is required");
      return;
    }
    if (!categoryId) {
      setError("Category selection is required");
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        sku: sku.trim(),
        description: description.trim() || undefined,
        price: price ? parseFloat(price) : undefined,
        stock: parseInt(stock, 10) || 0,
        categoryId,
        subcategoryId: subcategoryId || undefined,
        status,
      });
      router.push("/app/catalog");
    } catch (err: any) {
      setError(err?.message || "Failed to save product");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Core Product Details */}
        <div className="space-y-5 lg:col-span-2">
          <Card className="space-y-4">
            <div>
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                placeholder="e.g. Ergonomic Velvet Lounge Chair"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="sku">SKU (Stock Keeping Unit) *</Label>
              <Input
                id="sku"
                placeholder="e.g. CH-VELVET-01"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                required
              />
              <p className="mt-1 text-xs text-muted-foreground">
                SKU is trimmed and normalized case-insensitively for unique store indexing.
              </p>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe materials, dimensions, and craftsmanship..."
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="price">Price ($ USD)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="stock">Inventory Stock Count</Label>
                <Input
                  id="stock"
                  type="number"
                  step="1"
                  min="0"
                  placeholder="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Stock = 0 automatically triggers an "Out of stock" badge.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Taxonomy, Status & Publication */}
        <div className="space-y-5">
          <Card className="space-y-4">
            <h3 className="font-display text-base font-medium text-foreground">
              Organization
            </h3>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                id="category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId("");
                }}
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            {subcategories.length > 0 && (
              <div>
                <Label htmlFor="subcategory">Subcategory</Label>
                <Select
                  id="subcategory"
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                >
                  <option value="">None</option>
                  {subcategories.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="status">Publish Status</Label>
              <Select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option value="DRAFT">Draft (Private to store)</option>
                <option value="PUBLISHED">Published (Visible on storefront)</option>
                <option value="ARCHIVED">Archived</option>
              </Select>
            </div>
          </Card>

          <Card className="space-y-3">
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : initialData ? "Save Changes" : "Create Product"}
            </Button>

            <Link href="/app/catalog" className="block">
              <Button type="button" variant="ghost" className="w-full">
                Cancel
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    </form>
  );
}
