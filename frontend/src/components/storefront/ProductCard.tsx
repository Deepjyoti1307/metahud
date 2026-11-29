"use client";

import * as React from "react";
import Link from "next/link";
import { Package, ArrowUpRight, CheckCircle2 } from "lucide-react";
import type { PublicProductDTO } from "@aroma/shared";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: PublicProductDTO;
  storeSlug: string;
  viewMode?: "grid" | "list";
}

export function ProductCard({
  product,
  storeSlug,
  viewMode = "grid",
}: ProductCardProps) {
  const isOutOfStock = product.outOfStock || product.stock <= 0;

  if (viewMode === "list") {
    return (
      <Link
        href={`/s/${storeSlug}/p/${product.slug}`}
        className="group flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0c0c11]/80 p-4 hover:border-purple-500/40 hover:bg-[#121218] transition-all duration-300 backdrop-blur-xl shadow-lg"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-gradient-to-br from-purple-950/20 to-zinc-900/60 text-purple-300">
            <Package className="h-6 w-6 opacity-75" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base text-white font-medium truncate group-hover:text-purple-200 transition-colors">
              {product.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                {product.sku}
              </span>
              {product.category && (
                <span className="text-[11px] text-zinc-500 truncate">
                  {product.category.name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0 ml-4">
          <p className="font-display font-semibold text-white text-base">
            {product.price ? `$${Number(product.price).toFixed(2)}` : "Price on request"}
          </p>
          {isOutOfStock ? (
            <span className="inline-block mt-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-mono text-rose-300">
              Out of stock
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-mono text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>In stock</span>
            </span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/s/${storeSlug}/p/${product.slug}`}
      className="group relative flex flex-col rounded-2xl border border-white/[0.08] bg-[#0c0c11]/80 overflow-hidden hover:border-purple-500/40 hover:bg-[#121218] transition-all duration-300 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:shadow-[0_20px_50px_rgba(168,85,247,0.15)] hover:-translate-y-1"
    >
      {/* ── Visual Media Container ─────────────────────────────────── */}
      <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-br from-zinc-900/80 via-[#0d0d14] to-purple-950/20 flex items-center justify-center p-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(168,85,247,0.1),transparent_70%)] pointer-events-none" />

        {/* Tactile Furniture / Product Silhouette Icon */}
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/[0.08] bg-black/40 text-purple-300 shadow-xl group-hover:scale-105 group-hover:border-purple-500/30 transition-transform duration-300">
          <Package className="h-10 w-10 text-purple-300/80" />
        </div>

        {/* Top-Left: SKU Code Pill */}
        <div className="absolute top-3 left-3">
          <span className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-1 text-[10px] font-mono text-purple-300 backdrop-blur-md">
            {product.sku}
          </span>
        </div>

        {/* Top-Right: Stock Status Pill */}
        <div className="absolute top-3 right-3">
          {isOutOfStock ? (
            <span className="rounded-lg border border-rose-500/30 bg-rose-950/80 px-2.5 py-1 text-[10px] font-mono text-rose-300 backdrop-blur-md">
              Out of stock
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/80 px-2.5 py-1 text-[10px] font-mono text-emerald-300 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>In Stock</span>
            </span>
          )}
        </div>
      </div>

      {/* ── Product Info Block ─────────────────────────────────────── */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          {product.category && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block mb-1">
              {product.category.name}
            </span>
          )}

          <h3 className="font-display text-sm sm:text-base font-semibold text-white tracking-tight line-clamp-2 group-hover:text-purple-200 transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
              Price
            </span>
            <span className="font-display text-lg font-bold text-white">
              {product.price ? `$${Number(product.price).toFixed(2)}` : "On Request"}
            </span>
          </div>

          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-400 group-hover:border-purple-500/40 group-hover:bg-purple-600/20 group-hover:text-purple-200 transition-all duration-300">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
