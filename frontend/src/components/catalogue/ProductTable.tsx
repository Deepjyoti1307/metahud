"use client";

import * as React from "react";
import Link from "next/link";
import type { ProductDTO } from "@aroma/shared";
import { Badge, Button, Skeleton, EmptyState } from "@/components/ui";

interface ProductTableProps {
  products: ProductDTO[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onTogglePublish: (product: ProductDTO) => Promise<void>;
  onArchive: (productId: string) => Promise<void>;
  canEdit?: boolean;
}

export function ProductTable({
  products,
  loading,
  page,
  totalPages,
  onPageChange,
  onTogglePublish,
  onArchive,
  canEdit = true,
}: ProductTableProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products found"
        description="Try adjusting your search or filters, or add your first product."
        action={
          canEdit ? (
            <Link href="/app/catalog/new">
              <Button variant="primary">Add Product</Button>
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="rounded-xl border border-border bg-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-panel-2/50 text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {canEdit && <th className="px-4 py-3 font-medium text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-panel-2/40 transition">
                <td className="px-4 py-3 font-medium text-foreground">
                  <Link
                    href={`/app/catalog/${p.id}`}
                    className="hover:underline text-foreground"
                  >
                    {p.name}
                  </Link>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {p.sku}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {p.category?.name ?? "—"}
                  {p.subcategory?.name && (
                    <span className="text-xs text-muted-foreground/60">
                      {" "}/ {p.subcategory.name}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-foreground font-medium">
                  {p.price ? `$${Number(p.price).toFixed(2)}` : "—"}
                </td>
                <td className="px-4 py-3">
                  {p.stock > 0 ? (
                    <span className="text-xs text-emerald-400 font-medium">
                      {p.stock} in stock
                    </span>
                  ) : (
                    <Badge className="border-rose-900/50 bg-rose-950/40 text-rose-300">
                      Out of stock
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge
                    className={
                      p.status === "PUBLISHED"
                        ? "border-emerald-800/40 bg-emerald-950/30 text-emerald-300"
                        : "border-zinc-700 bg-zinc-800 text-zinc-300"
                    }
                  >
                    {p.status}
                  </Badge>
                </td>
                {canEdit && (
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        className="h-8 px-2 text-xs"
                        onClick={() => onTogglePublish(p)}
                      >
                        {p.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      </Button>
                      <Link href={`/app/catalog/${p.id}`}>
                        <Button variant="secondary" className="h-8 px-2 text-xs">
                          Edit
                        </Button>
                      </Link>
                      <Button
                        variant="destructive"
                        className="h-8 px-2 text-xs"
                        onClick={() => {
                          if (confirm(`Archive product "${p.name}"?`)) {
                            onArchive(p.id);
                          }
                        }}
                      >
                        Archive
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border px-4 py-3 bg-panel-2/30">
          <p className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="h-8 px-3 text-xs"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              className="h-8 px-3 text-xs"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
