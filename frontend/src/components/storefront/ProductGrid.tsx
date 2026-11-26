"use client";

import * as React from "react";
import type { PublicProductDTO } from "@aroma/shared";
import { ProductCard } from "./ProductCard";
import { Button, EmptyState } from "@/components/ui";

interface ProductGridProps {
  products: PublicProductDTO[];
  storeSlug: string;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function ProductGrid({
  products,
  storeSlug,
  page,
  totalPages,
  onPageChange,
}: ProductGridProps) {
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  if (products.length === 0) {
    return (
      <EmptyState
        title="No items found"
        description="There are currently no published products matching this selection."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* View Toggle Bar */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Showing {products.length} {products.length === 1 ? "product" : "products"}
        </span>

        <div className="flex items-center gap-1 border border-border rounded-lg p-0.5 bg-panel">
          <button
            onClick={() => setViewMode("grid")}
            className={`px-2.5 py-1 rounded text-xs font-medium transition ${
              viewMode === "grid"
                ? "bg-panel-2 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`px-2.5 py-1 rounded text-xs font-medium transition ${
              viewMode === "list"
                ? "bg-panel-2 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            List
          </button>
        </div>
      </div>

      {/* Grid or List Layout */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              storeSlug={storeSlug}
              viewMode="grid"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              storeSlug={storeSlug}
              viewMode="list"
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6 border-t border-border">
          <Button
            variant="secondary"
            className="h-9 px-4 text-xs"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground px-2">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="secondary"
            className="h-9 px-4 text-xs"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
