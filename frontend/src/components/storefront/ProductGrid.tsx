"use client";

import * as React from "react";
import { LayoutGrid, List, ChevronLeft, ChevronRight, PackageSearch } from "lucide-react";
import type { PublicProductDTO } from "@aroma/shared";
import { ProductCard } from "./ProductCard";
import { cn } from "@/lib/utils";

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
      <div className="flex flex-col items-center justify-center rounded-3xl border border-white/[0.08] bg-zinc-900/30 p-12 text-center backdrop-blur-xl">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-purple-300 mb-4">
          <PackageSearch className="h-8 w-8" />
        </div>
        <h3 className="font-display text-lg font-semibold text-white">No items found</h3>
        <p className="mt-1 text-xs sm:text-sm text-zinc-400 max-w-sm">
          No published catalogue items match your current search query or category filter.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Top Bar: Count & View Mode Toggle ─────────────────────── */}
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <span>
            Showing <strong className="text-white">{products.length}</strong> items
          </span>
          <span className="text-zinc-600">•</span>
          <span>
            Page <strong className="text-purple-300">{page}</strong> of{" "}
            <strong>{totalPages}</strong>
          </span>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-zinc-950/60 p-1">
          <button
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
              viewMode === "grid"
                ? "bg-purple-600/30 text-white border border-purple-500/30 shadow-sm"
                : "text-zinc-400 hover:text-white",
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>

          <button
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all",
              viewMode === "list"
                ? "bg-purple-600/30 text-white border border-purple-500/30 shadow-sm"
                : "text-zinc-400 hover:text-white",
            )}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">List</span>
          </button>
        </div>
      </div>

      {/* ── Grid vs List Content ──────────────────────────────────── */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

      {/* ── Pagination Controls ───────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-zinc-900/60 px-3 py-2 text-xs font-medium text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[0.05] hover:text-white transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1 px-2 font-mono text-xs text-zinc-400">
            <span>{page}</span>
            <span className="text-zinc-600">/</span>
            <span>{totalPages}</span>
          </div>

          <button
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-zinc-900/60 px-3 py-2 text-xs font-medium text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/[0.05] hover:text-white transition"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
