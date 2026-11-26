"use client";

import * as React from "react";
import { Input, Select, Button } from "@/components/ui";
import type { CategoryDTO } from "@aroma/shared";
import Link from "next/link";

interface ProductFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  categoryId: string;
  onCategoryChange: (value: string) => void;
  stock: string;
  onStockChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  categories: CategoryDTO[];
  canCreate?: boolean;
}

export function ProductFilterBar({
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  stock,
  onStockChange,
  status,
  onStatusChange,
  categories,
  canCreate = true,
}: ProductFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <div className="w-full md:w-64">
          <Input
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="w-40">
          <Select
            value={categoryId}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-36">
          <Select value={stock} onChange={(e) => onStockChange(e.target.value)}>
            <option value="ALL">All Stock</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </Select>
        </div>

        <div className="w-36">
          <Select value={status} onChange={(e) => onStatusChange(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </Select>
        </div>
      </div>

      {canCreate && (
        <div className="flex items-center gap-2">
          <Link href="/app/catalog/new">
            <Button variant="primary">Add Product</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
