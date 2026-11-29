"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Sparkles, X, ExternalLink } from "lucide-react";
import type { PublicCategoryDTO } from "@aroma/shared";
import { cn } from "@/lib/utils";

interface StoreHeaderProps {
  storeSlug: string;
  storeName: string;
  categories: PublicCategoryDTO[];
  activeCategorySlug?: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  announcement?: string;
  primaryColor?: string;
}

export function StoreHeader({
  storeSlug,
  storeName,
  categories,
  activeCategorySlug,
  searchQuery,
  onSearchChange,
  announcement,
  primaryColor,
}: StoreHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/85 backdrop-blur-2xl">
      {/* ── 1. ANNOUNCEMENT BANNER (LIVE THEME DRIVEN) ────────────── */}
      {announcement && (
        <div
          className="px-4 py-2 text-center text-xs font-medium text-white transition-colors flex items-center justify-center gap-2"
          style={{
            backgroundColor: primaryColor || "#6d28d9",
            backgroundImage: "linear-gradient(90deg, rgba(255,255,255,0.05), transparent)",
          }}
        >
          <Sparkles className="h-3 w-3 text-white/80 animate-pulse" />
          <span>{announcement}</span>
        </div>
      )}

      {/* ── 2. MAIN HEADER BAR ────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Brand Logo & Sub-tag */}
          <div className="flex items-center gap-3">
            <Link
              href={`/s/${storeSlug}`}
              className="group flex items-center gap-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-600/20 text-purple-200 group-hover:scale-105 transition-transform shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-xl sm:text-2xl tracking-tight text-white group-hover:text-purple-200 transition-colors">
                  {storeName}
                </span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest -mt-0.5">
                  Digital Catalogue
                </span>
              </div>
            </Link>

            <span className="hidden sm:inline-block rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-mono text-zinc-400">
              4,500 SKUs Live
            </span>
          </div>

          {/* Search Bar & Merchant Login Shortcut */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="search"
                placeholder="Search 4,500+ products or SKU..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-zinc-900/60 pl-9 pr-8 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <Link
              href="/login"
              className="hidden lg:flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-zinc-900/40 px-3 py-2 text-xs font-mono text-zinc-400 hover:bg-white/[0.05] hover:text-white transition"
            >
              <span>Portal</span>
              <ExternalLink className="h-3 w-3 text-zinc-500" />
            </Link>
          </div>
        </div>

        {/* ── 3. HORIZONTAL CATEGORY PILLS ──────────────────────────── */}
        {categories.length > 0 && (
          <nav className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 text-xs scrollbar-none">
            <Link
              href={`/s/${storeSlug}`}
              className={cn(
                "rounded-full px-4 py-1.5 font-medium transition-all whitespace-nowrap",
                !activeCategorySlug
                  ? "bg-purple-600/90 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]"
                  : "border border-white/[0.08] bg-zinc-900/50 text-zinc-400 hover:text-white hover:border-white/20",
              )}
            >
              All Items (4,500+)
            </Link>

            {categories.map((c) => {
              const isActive = activeCategorySlug === c.slug;
              return (
                <Link
                  key={c.id}
                  href={`/s/${storeSlug}?category=${c.slug}`}
                  className={cn(
                    "rounded-full px-4 py-1.5 font-medium transition-all whitespace-nowrap",
                    isActive
                      ? "bg-purple-600/90 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]"
                      : "border border-white/[0.08] bg-zinc-900/50 text-zinc-400 hover:text-white hover:border-white/20",
                  )}
                >
                  {c.name}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
