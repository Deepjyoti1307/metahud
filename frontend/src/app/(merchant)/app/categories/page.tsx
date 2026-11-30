"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { CategoryManager } from "@/components/catalogue/CategoryManager";
import { Skeleton } from "@/components/ui";
import { api, apiErrorMessage } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { CategoryDTO } from "@aroma/shared";

export default function CategoriesPage() {
  const { activeMerchantId, can } = useAuth();
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);

  const canEdit = can("CATEGORY_WRITE");

  const fetchCategories = React.useCallback(async () => {
    if (!activeMerchantId) return;
    setLoading(true);
    try {
      const res = await api<{ ok: boolean; data: CategoryDTO[] }>("/api/catalog/categories");
      setCategories(res.data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    } finally {
      setLoading(false);
    }
  }, [activeMerchantId]);

  React.useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function handleCreateCategory(name: string) {
    await api("/api/catalog/categories", {
      method: "POST",
      body: { name },
    });
    fetchCategories();
  }

  async function handleDeleteCategory(categoryId: string) {
    await api(`/api/catalog/categories/${categoryId}`, {
      method: "DELETE",
    });
    fetchCategories();
  }

  async function handleCreateSubcategory(categoryId: string, name: string) {
    await api(`/api/catalog/categories/${categoryId}/subcategories`, {
      method: "POST",
      body: { name },
    });
    fetchCategories();
  }

  async function handleDeleteSubcategory(subcategoryId: string) {
    await api(`/api/catalog/subcategories/${subcategoryId}`, {
      method: "DELETE",
    });
    fetchCategories();
  }

  return (
    <RequireAuth>
      <Shell title="Categories">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} className="h-36 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <CategoryManager
            categories={categories}
            onCreateCategory={handleCreateCategory}
            onDeleteCategory={handleDeleteCategory}
            onCreateSubcategory={handleCreateSubcategory}
            onDeleteSubcategory={handleDeleteSubcategory}
            canEdit={canEdit}
          />
        )}
      </Shell>
    </RequireAuth>
  );
}
