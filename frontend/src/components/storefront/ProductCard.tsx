"use client";

import * as React from "react";
import Link from "next/link";
import type { PublicProductDTO } from "@aroma/shared";
import { Badge } from "@/components/ui";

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
        className="flex items-center justify-between rounded-xl border border-border bg-panel p-4 hover:border-border/80 transition hover:bg-panel-2/40"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-panel-2 text-muted-foreground text-xs font-mono">
            {product.media[0]?.type === "IMAGE" ? "📷" : "📦"}
          </div>
          <div>
            <h3 className="font-display text-base text-foreground font-medium">
              {product.name}
            </h3>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              SKU: {product.sku}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="font-medium text-foreground text-base">
            {product.price ? `$${Number(product.price).toFixed(2)}` : "Price on request"}
          </p>
          {isOutOfStock ? (
            <Badge className="border-rose-900/50 bg-rose-950/40 text-rose-300 text-[10px] mt-1">
              Out of stock
            </Badge>
          ) : (
            <span className="text-xs text-emerald-400 mt-1 block">In stock</span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/s/${storeSlug}/p/${product.slug}`}
      className="group flex flex-col rounded-xl border border-border bg-panel overflow-hidden transition hover:border-zinc-700 hover:shadow-lg"
    >
      {/* Product Image / Placeholder */}
      <div className="relative aspect-square w-full bg-panel-2 flex items-center justify-center text-3xl text-muted-foreground/40 group-hover:bg-panel-2/70 transition">
        {product.media && product.media.length > 0 ? (
          <div className="text-sm font-mono text-muted-foreground">
            {product.media[0].type} Preview
          </div>
        ) : (
          <span className="font-display italic text-2xl text-muted-foreground/20">
            Aroma
          </span>
        )}

        {isOutOfStock && (
          <div className="absolute top-3 right-3">
            <Badge className="border-rose-900/50 bg-rose-950/90 text-rose-300 font-medium">
              Out of stock
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-mono text-muted-foreground">
          {product.sku}
        </span>
        <h3 className="font-display text-base text-foreground font-medium mt-1 group-hover:text-primary transition line-clamp-2">
          {product.name}
        </h3>

        <div className="mt-auto pt-3 flex items-center justify-between border-t border-border/40">
          <span className="font-medium text-foreground">
            {product.price ? `$${Number(product.price).toFixed(2)}` : "—"}
          </span>
          {!isOutOfStock && (
            <span className="text-xs text-emerald-400">Available</span>
          )}
        </div>
      </div>
    </Link>
  );
}
