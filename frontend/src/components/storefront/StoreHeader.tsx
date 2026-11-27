"use client";

import * as React from "react";
import Link from "next/link";
import { Input } from "@/components/ui";
import type { PublicCategoryDTO } from "@aroma/shared";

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
    <header className="border-b border-border bg-panel sticky top-0 z-40 backdrop-blur-md bg-panel/90">
      {announcement && (
        <div
          className="px-4 py-2 text-center text-xs font-medium text-white transition-colors"
          style={{ backgroundColor: primaryColor || "hsl(var(--accent-violet))" }}
        >
          {announcement}
        </div>
      )}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/s/${storeSlug}`}
            className="font-display text-2xl tracking-tight text-foreground hover:opacity-90 transition"
          >
            {storeName}
          </Link>

          <div className="w-full sm:w-72">
            <Input
              type="search"
              placeholder="Search products or SKU..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="bg-panel-2 text-sm"
            />
          </div>
        </div>

        {/* Category Navigation Pills */}
        {categories.length > 0 && (
          <nav className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 text-sm no-scrollbar">
            <Link
              href={`/s/${storeSlug}`}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition whitespace-nowrap ${
                !activeCategorySlug
                  ? "bg-foreground text-background font-semibold"
                  : "bg-panel-2 text-muted-foreground hover:text-foreground"
              }`}
            >
              All Items
            </Link>
            {categories.map((c) => {
              const isActive = activeCategorySlug === c.slug;
              return (
                <Link
                  key={c.id}
                  href={`/s/${storeSlug}?category=${c.slug}`}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition whitespace-nowrap ${
                    isActive
                      ? "bg-foreground text-background font-semibold"
                      : "bg-panel-2 text-muted-foreground hover:text-foreground"
                  }`}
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
