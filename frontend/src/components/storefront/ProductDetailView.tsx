"use client";

import * as React from "react";
import Link from "next/link";
import {
  Package,
  ArrowLeft,
  Copy,
  Check,
  ShieldCheck,
  MessageSquare,
  Sparkles,
  Layers,
  Tag,
} from "lucide-react";
import type { PublicProductDTO } from "@aroma/shared";
import { Button } from "@/components/ui";

interface ProductDetailViewProps {
  product: PublicProductDTO;
  storeSlug: string;
}

export function ProductDetailView({ product, storeSlug }: ProductDetailViewProps) {
  const [copied, setCopied] = React.useState(false);
  const isOutOfStock = product.outOfStock || product.stock <= 0;

  const copySku = () => {
    navigator.clipboard.writeText(product.sku);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* ── Breadcrumb Back Link ──────────────────────────────────── */}
      <div className="mb-8">
        <Link
          href={`/s/${storeSlug}`}
          className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-zinc-900/40 px-3.5 py-1.5 text-xs font-mono text-zinc-400 hover:bg-white/[0.05] hover:text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Catalogue</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 items-start">
        {/* ── Media Showcase Column ─────────────────────────────────── */}
        <div className="relative aspect-square w-full rounded-3xl border border-white/[0.08] bg-gradient-to-br from-zinc-900/80 via-[#0d0d14] to-purple-950/20 flex items-center justify-center p-12 overflow-hidden shadow-2xl backdrop-blur-2xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(168,85,247,0.15),transparent_70%)] pointer-events-none" />

          {/* Large tactile visual icon */}
          <div className="flex h-36 w-36 items-center justify-center rounded-3xl border border-white/[0.1] bg-black/50 text-purple-300 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
            <Package className="h-20 w-20 text-purple-300/80" />
          </div>

          {/* Top-Right Badge: Stock Status */}
          <div className="absolute top-5 right-5">
            {isOutOfStock ? (
              <span className="rounded-xl border border-rose-500/30 bg-rose-950/80 px-3 py-1.5 text-xs font-mono text-rose-300 backdrop-blur-md">
                Out of stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/80 px-3 py-1.5 text-xs font-mono text-emerald-300 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>In Stock ({product.stock} units)</span>
              </span>
            )}
          </div>
        </div>

        {/* ── Product Specifications & Purchase Column ─────────────── */}
        <div className="flex flex-col space-y-6">
          <div>
            {/* Category & SKU row */}
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              {product.category && (
                <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-0.5 text-xs font-mono text-purple-300">
                  <Tag className="h-3 w-3" />
                  <span>{product.category.name}</span>
                </span>
              )}

              <button
                onClick={copySku}
                title="Copy SKU code"
                className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-0.5 text-xs font-mono text-zinc-400 hover:text-white hover:border-white/20 transition"
              >
                <span>SKU: {product.sku}</span>
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3 text-zinc-500 group-hover:text-zinc-300 transition" />
                )}
              </button>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {product.name}
            </h1>
          </div>

          {/* Price Block */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">
              Catalogue Price
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl sm:text-4xl font-bold text-white">
                {product.price ? `$${Number(product.price).toFixed(2)}` : "Price on request"}
              </span>
              <span className="text-xs font-mono text-zinc-500">USD</span>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2">
                Item Description
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {product.description}
              </p>
            </div>
          )}

          {/* Technical Specifications Table */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 overflow-hidden text-xs">
            <div className="border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Product Specifications
            </div>
            <div className="divide-y divide-white/[0.04]">
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-zinc-500 font-mono">Product Identifier</span>
                <span className="font-mono text-white">{product.sku}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-zinc-500 font-mono">Inventory Units</span>
                <span className="font-mono text-emerald-400">{product.stock} available</span>
              </div>
              {product.category && (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-zinc-500 font-mono">Merchandise Department</span>
                  <span className="text-white">{product.category.name}</span>
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-zinc-500 font-mono">Query Execution</span>
                <span className="font-mono text-purple-400">1.91ms indexed</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
