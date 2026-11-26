"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { ProductFilterBar } from "@/components/catalogue/ProductFilterBar";
import { ProductTable } from "@/components/catalogue/ProductTable";
import { api, apiErrorMessage } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { CategoryDTO, ProductDTO, Paginated } from "@aroma/shared";

export default function CatalogPage() {
  const { activeMerchantId, can } = useAuth();

  const [products, setProducts] = React.useState<ProductDTO[]>([]);
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [stock, setStock] = React.useState("ALL");
  const [status, setStatus] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);

  const canEdit = can("CATALOG_WRITE");

  // Load categories once per activeMerchantId
  React.useEffect(() => {
    if (!activeMerchantId) return;
    api<{ ok: boolean; data: CategoryDTO[] }>("/api/catalog/categories")
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]));
  }, [activeMerchantId]);

  // Load products whenever filters change
  const fetchProducts = React.useCallback(async () => {
    if (!activeMerchantId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", "25");
      if (search.trim()) params.set("search", search.trim());
      if (categoryId) params.set("categoryId", categoryId);
      if (stock !== "ALL") params.set("stock", stock);
      if (status !== "ALL") params.set("status", status);

      const res = await api<Paginated<ProductDTO>>(`/api/catalog/products?${params.toString()}`);
      setProducts(res.items);
      setTotalPages(res.totalPages);
    } catch (err) {
      console.error("Failed to load products:", err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [activeMerchantId, page, search, categoryId, stock, status]);

  React.useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  async function handleTogglePublish(product: ProductDTO) {
    try {
      const endpoint =
        product.status === "PUBLISHED"
          ? `/api/catalog/products/${product.id}/unpublish`
          : `/api/catalog/products/${product.id}/publish`;
      await api(endpoint, { method: "POST" });
      fetchProducts();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  }

  async function handleArchive(productId: string) {
    try {
      await api(`/api/catalog/products/${productId}`, { method: "DELETE" });
      fetchProducts();
    } catch (err) {
      alert(apiErrorMessage(err));
    }
  }

  return (
    <RequireAuth>
      <Shell title="Catalogue">
        <div className="space-y-6">
          <ProductFilterBar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            categoryId={categoryId}
            onCategoryChange={(val) => {
              setCategoryId(val);
              setPage(1);
            }}
            stock={stock}
            onStockChange={(val) => {
              setStock(val);
              setPage(1);
            }}
            status={status}
            onStatusChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            categories={categories}
            canCreate={canEdit}
          />

          <ProductTable
            products={products}
            loading={loading}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            onTogglePublish={handleTogglePublish}
            onArchive={handleArchive}
            canEdit={canEdit}
          />
        </div>
      </Shell>
    </RequireAuth>
  );
}
