"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ProductDetailView } from "@/components/storefront/ProductDetailView";
import { Skeleton } from "@/components/ui";
import { API_BASE } from "@/lib/api-client";
import type { PublicProductDTO } from "@aroma/shared";

export default function PublicProductPage() {
  const params = useParams<{ storeSlug: string; productSlug: string }>();
  const storeSlug = params?.storeSlug ?? "";
  const productSlug = params?.productSlug ?? "";

  const [product, setProduct] = React.useState<PublicProductDTO | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    if (!storeSlug || !productSlug) return;
    setLoading(true);

    fetch(
      `${API_BASE}/api/public/stores/${storeSlug}/products/${productSlug}`,
      { cache: "no-store" },
    )
      .then((r) => {
        if (!r.ok) {
          setNotFound(true);
          return null;
        }
        return r.json();
      })
      .then((res) => {
        if (res?.data) {
          setProduct(res.data);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [storeSlug, productSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-[#fafafa]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-8 w-40 mb-6 rounded-xl bg-zinc-900/60" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Skeleton className="aspect-square w-full rounded-3xl bg-zinc-900/60" />
            <div className="space-y-4">
              <Skeleton className="h-10 w-3/4 rounded-xl bg-zinc-900/60" />
              <Skeleton className="h-6 w-1/3 rounded-xl bg-zinc-900/60" />
              <Skeleton className="h-24 w-full rounded-2xl bg-zinc-900/60" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex items-center justify-center p-6">
        <div className="mx-auto max-w-md text-center rounded-3xl border border-white/[0.08] bg-zinc-900/40 p-10 backdrop-blur-xl">
          <h1 className="font-display text-2xl text-white font-semibold">
            Product Not Found
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400">
            This product is either unavailable, unpublished, or has been removed from the catalogue.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex flex-col">
      <main className="flex-1">
        <ProductDetailView product={product} storeSlug={storeSlug} />
      </main>

      <footer className="border-t border-white/[0.08] bg-[#0c0c11] py-8 text-xs text-zinc-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 Aroma Inc. All rights reserved.</p>
          <p className="font-mono text-zinc-400">
            Powered by Aroma Digital Catalogue Platform • 1.91ms Query Engine
          </p>
        </div>
      </footer>
    </div>
  );
}
