"use client";

import * as React from "react";
import Link from "next/link";
import type { PublicProductDTO } from "@aroma/shared";
import { Badge, Button } from "@/components/ui";

interface ProductDetailViewProps {
  product: PublicProductDTO;
  storeSlug: string;
}

export function ProductDetailView({ product, storeSlug }: ProductDetailViewProps) {
  const isOutOfStock = product.outOfStock || product.stock <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          href={`/s/${storeSlug}`}
          className="text-xs text-muted-foreground hover:text-foreground transition inline-flex items-center gap-1.5"
        >
          ← Back to catalogue
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        {/* Media Column */}
        <div className="space-y-4">
          <div className="aspect-square w-full rounded-2xl border border-border bg-panel-2 flex items-center justify-center text-4xl text-muted-foreground/30 overflow-hidden">
            {product.media && product.media.length > 0 ? (
              <div className="text-center">
                <span className="text-6xl mb-2 block">📷</span>
                <span className="text-xs font-mono text-muted-foreground">
                  {product.media[0].type}
                </span>
              </div>
            ) : (
              <span className="font-display italic text-3xl text-muted-foreground/20">
                Aroma Visual
              </span>
            )}
          </div>
        </div>

        {/* Details Column */}
        <div className="flex flex-col justify-start space-y-6">
          <div>
            <span className="font-mono text-xs text-muted-foreground tracking-wide uppercase">
              SKU: {product.sku}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl text-foreground font-semibold mt-1">
              {product.name}
            </h1>
            {product.category && (
              <p className="mt-1 text-sm text-muted-foreground">
                Category: <span className="text-foreground">{product.category.name}</span>
              </p>
            )}
          </div>

          <div className="border-y border-border py-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-3xl text-foreground font-medium">
                {product.price ? `$${Number(product.price).toFixed(2)}` : "Price on request"}
              </span>

              {isOutOfStock ? (
                <Badge className="border-rose-900/50 bg-rose-950/50 text-rose-300 font-medium px-3 py-1">
                  Out of stock
                </Badge>
              ) : (
                <Badge className="border-emerald-800/40 bg-emerald-950/40 text-emerald-300 font-medium px-3 py-1">
                  In stock ({product.stock} available)
                </Badge>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Product Overview
            </h3>
            <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">
              {product.description || "No detailed description provided for this product."}
            </p>
          </div>

          <div className="pt-4">
            <Link href={`/s/${storeSlug}`}>
              <Button variant="secondary" className="w-full">
                Browse More Products
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
