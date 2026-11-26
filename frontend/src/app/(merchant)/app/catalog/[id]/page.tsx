"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { ProductForm } from "@/components/catalogue/ProductForm";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { CategoryDTO, ProductDTO, ProductCreateInput } from "@aroma/shared";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const { activeMerchantId } = useAuth();

  const [product, setProduct] = React.useState<ProductDTO | null>(null);
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!activeMerchantId || !params?.id) return;

    Promise.all([
      api<{ ok: boolean; data: ProductDTO }>(`/api/catalog/products/${params.id}`),
      api<{ ok: boolean; data: CategoryDTO[] }>("/api/catalog/categories"),
    ])
      .then(([prodRes, catRes]) => {
        setProduct(prodRes.data);
        setCategories(catRes.data);
      })
      .catch((err) => console.error("Failed to load product for editing:", err))
      .finally(() => setLoading(false));
  }, [activeMerchantId, params?.id]);

  async function handleUpdateProduct(data: ProductCreateInput) {
    if (!params?.id) return;
    await api(`/api/catalog/products/${params.id}`, {
      method: "PATCH",
      body: data,
    });
  }

  return (
    <RequireAuth>
      <Shell title="Edit Product">
        <div className="mx-auto max-w-5xl py-2">
          <div className="mb-6">
            <h1 className="font-display text-2xl text-foreground font-semibold">
              Edit: {product?.name ?? "Product"}
            </h1>
            <p className="text-sm text-muted-foreground font-mono">
              SKU: {product?.sku}
            </p>
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading product details...</p>
          ) : product ? (
            <ProductForm
              initialData={product}
              categories={categories}
              onSubmit={handleUpdateProduct}
            />
          ) : (
            <p className="text-sm text-rose-400">Product not found.</p>
          )}
        </div>
      </Shell>
    </RequireAuth>
  );
}
