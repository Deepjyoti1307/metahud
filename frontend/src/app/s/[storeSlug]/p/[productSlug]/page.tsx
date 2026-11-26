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
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-40 mb-6 rounded-md" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4 rounded-md" />
            <Skeleton className="h-6 w-1/3 rounded-md" />
            <Skeleton className="h-24 w-full rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl text-foreground font-semibold">
          Product Not Found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This product is either unavailable, unpublished, or has been removed.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <main className="flex-1">
        <ProductDetailView product={product} storeSlug={storeSlug} />
      </main>

      <footer className="border-t border-border bg-panel py-6 text-center text-xs text-muted-foreground">
        Powered by Aroma Digital Catalogue Platform
      </footer>
    </div>
  );
}
