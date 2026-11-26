"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { ProductForm } from "@/components/catalogue/ProductForm";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { CategoryDTO, ProductCreateInput } from "@aroma/shared";

export default function NewProductPage() {
  const { activeMerchantId } = useAuth();
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!activeMerchantId) return;
    api<{ ok: boolean; data: CategoryDTO[] }>("/api/catalog/categories")
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, [activeMerchantId]);

  async function handleCreateProduct(data: ProductCreateInput) {
    await api("/api/catalog/products", {
      method: "POST",
      body: data,
    });
  }

  return (
    <RequireAuth>
      <Shell title="Create Product">
        <div className="mx-auto max-w-5xl py-2">
          <div className="mb-6">
            <h1 className="font-display text-2xl text-foreground font-semibold">
              New Catalogue Product
            </h1>
            <p className="text-sm text-muted-foreground">
              Add a product to your inventory with unique SKU and category taxonomy.
            </p>
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading store categories...</p>
          ) : (
            <ProductForm
              categories={categories}
              onSubmit={handleCreateProduct}
            />
          )}
        </div>
      </Shell>
    </RequireAuth>
  );
}
