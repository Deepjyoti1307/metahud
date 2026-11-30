"use client";

import * as React from "react";
import type { CategoryDTO } from "@aroma/shared";
import { Button, Input, Card, Badge, Dialog, EmptyState } from "@/components/ui";

interface CategoryManagerProps {
  categories: CategoryDTO[];
  onCreateCategory: (name: string) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onCreateSubcategory: (categoryId: string, name: string) => Promise<void>;
  onDeleteSubcategory: (subcategoryId: string) => Promise<void>;
  canEdit?: boolean;
}

export function CategoryManager({
  categories,
  onCreateCategory,
  onDeleteCategory,
  onCreateSubcategory,
  onDeleteSubcategory,
  canEdit = true,
}: CategoryManagerProps) {
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [isAddingCat, setIsAddingCat] = React.useState(false);

  const [subcatModalCategory, setSubcatModalCategory] = React.useState<CategoryDTO | null>(null);
  const [newSubcategoryName, setNewSubcategoryName] = React.useState("");

  const [error, setError] = React.useState<string | null>(null);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setError(null);
    try {
      await onCreateCategory(newCategoryName.trim());
      setNewCategoryName("");
      setIsAddingCat(false);
    } catch (err: any) {
      setError(err?.message || "Failed to create category");
    }
  }

  async function handleAddSubcategory(e: React.FormEvent) {
    e.preventDefault();
    if (!subcatModalCategory || !newSubcategoryName.trim()) return;
    setError(null);
    try {
      await onCreateSubcategory(subcatModalCategory.id, newSubcategoryName.trim());
      setNewSubcategoryName("");
      setSubcatModalCategory(null);
    } catch (err: any) {
      setError(err?.message || "Failed to create subcategory");
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-rose-900/50 bg-rose-950/40 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl text-foreground">Catalogue Categories</h2>
          <p className="text-sm text-muted-foreground">
            Organize products into hierarchical departments and subcategories for customer navigation.
          </p>
        </div>
        {canEdit && (
          <Button variant="primary" onClick={() => setIsAddingCat(true)}>
            + Add Category
          </Button>
        )}
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No categories yet"
          description="Create your first catalogue category to organize products for customer navigation."
          action={
            canEdit ? (
              <Button variant="primary" onClick={() => setIsAddingCat(true)}>
                + Add Category
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((c) => (
          <Card key={c.id} className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg text-foreground">{c.name}</h3>
                <span className="font-mono text-xs text-muted-foreground">/{c.slug}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="text-xs">
                  {c.productCount ?? 0} {c.productCount === 1 ? "product" : "products"}
                </Badge>
                {canEdit && (
                  <Button
                    variant="ghost"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-rose-400"
                    title="Delete category"
                    onClick={() => {
                      if (confirm(`Delete category "${c.name}"?`)) {
                        onDeleteCategory(c.id).catch((err) => setError(err.message));
                      }
                    }}
                  >
                    ✕
                  </Button>
                )}
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Subcategories
                </span>
                {canEdit && (
                  <button
                    onClick={() => setSubcatModalCategory(c)}
                    className="text-xs text-muted-foreground hover:text-foreground transition underline"
                  >
                    + Add Subcategory
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {c.subcategories && c.subcategories.length > 0 ? (
                  c.subcategories.map((sc) => (
                    <span
                      key={sc.id}
                      className="inline-flex items-center gap-1.5 rounded-md bg-panel-2 px-2.5 py-1 text-xs text-foreground border border-border"
                    >
                      {sc.name}
                      {canEdit && (
                        <button
                          onClick={() => {
                            if (confirm(`Delete subcategory "${sc.name}"?`)) {
                              onDeleteSubcategory(sc.id).catch((err) => setError(err.message));
                            }
                          }}
                          className="text-muted-foreground hover:text-rose-400 text-xs ml-1"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground italic">
                    No subcategories added yet
                  </span>
                )}
              </div>
            </div>
          </Card>
        ))}
        </div>
      )}

      {/* Add Category Dialog */}
      <Dialog
        open={isAddingCat}
        onClose={() => setIsAddingCat(false)}
        title="Create Category"
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Category Name *
            </label>
            <Input
              placeholder="e.g. Dining & Living"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsAddingCat(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Subcategory Dialog */}
      <Dialog
        open={Boolean(subcatModalCategory)}
        onClose={() => setSubcatModalCategory(null)}
        title={`Add Subcategory to "${subcatModalCategory?.name}"`}
      >
        <form onSubmit={handleAddSubcategory} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Subcategory Name *
            </label>
            <Input
              placeholder="e.g. Dining Chairs"
              value={newSubcategoryName}
              onChange={(e) => setNewSubcategoryName(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSubcatModalCategory(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
