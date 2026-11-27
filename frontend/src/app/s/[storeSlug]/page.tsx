"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import { StoreHeader } from "@/components/storefront/StoreHeader";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { Skeleton } from "@/components/ui";
import { API_BASE } from "@/lib/api-client";
import type {
  PublicStoreDTO,
  PublicCategoryDTO,
  PublicProductDTO,
  ThemeConfigDTO,
  Paginated,
} from "@aroma/shared";

function StoreContent() {
  const params = useParams<{ storeSlug: string }>();
  const searchParams = useSearchParams();
  const storeSlug = params?.storeSlug ?? "";

  const categorySlug = searchParams.get("category") || "";

  const [store, setStore] = React.useState<PublicStoreDTO | null>(null);
  const [categories, setCategories] = React.useState<PublicCategoryDTO[]>([]);
  const [products, setProducts] = React.useState<PublicProductDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [search, setSearch] = React.useState("");

  // Fetch store details & categories
  React.useEffect(() => {
    if (!storeSlug) return;
    Promise.all([
      fetch(`${API_BASE}/api/public/stores/${storeSlug}`, { cache: "no-store" }).then(
        (r) => r.json(),
      ),
      fetch(`${API_BASE}/api/public/stores/${storeSlug}/categories`, {
        cache: "no-store",
      }).then((r) => r.json()),
    ])
      .then(([storeRes, catRes]) => {
        if (storeRes.ok) setStore(storeRes.data);
        if (catRes.ok) setCategories(catRes.data);
      })
      .catch((err) => console.error("Failed to load store data:", err));
  }, [storeSlug]);

  // Fetch products matching category and search filter
  React.useEffect(() => {
    if (!storeSlug) return;
    setLoading(true);

    const query = new URLSearchParams();
    query.set("page", String(page));
    query.set("pageSize", "24");
    if (categorySlug) query.set("categorySlug", categorySlug);
    if (search.trim()) query.set("search", search.trim());

    fetch(`${API_BASE}/api/public/stores/${storeSlug}/products?${query.toString()}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((res: Paginated<PublicProductDTO> & { ok?: boolean }) => {
        if (res.items) {
          setProducts(res.items);
          setTotalPages(res.totalPages);
        }
      })
      .catch((err) => console.error("Failed to load products:", err))
      .finally(() => setLoading(false));
  }, [storeSlug, categorySlug, search, page]);

  const publishedTheme = (store?.theme as ThemeConfigDTO | null) ?? null;
  const fontClass =
    publishedTheme?.fontFamily === "serif"
      ? "font-serif"
      : publishedTheme?.fontFamily === "mono"
      ? "font-mono"
      : "font-sans";

  return (
    <div className={`min-h-screen bg-background text-foreground flex flex-col ${fontClass}`}>
      <StoreHeader
        storeSlug={storeSlug}
        storeName={store?.name ?? storeSlug}
        categories={categories}
        activeCategorySlug={categorySlug}
        searchQuery={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        announcement={publishedTheme?.announcement}
        primaryColor={publishedTheme?.primaryColor}
      />

      {publishedTheme?.bannerText && (
        <div
          className="border-b border-border py-8 px-4 text-center space-y-2"
          style={{
            background: publishedTheme.primaryColor
              ? `linear-gradient(180deg, ${publishedTheme.primaryColor}18 0%, transparent 100%)`
              : undefined,
          }}
        >
          <div className="max-w-4xl mx-auto">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {publishedTheme.bannerText}
            </h1>
          </div>
        </div>
      )}

      <main className="flex-1 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 w-full">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <ProductGrid
            products={products}
            storeSlug={storeSlug}
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}
      </main>

      <footer className="border-t border-border bg-panel py-6 text-center text-xs text-muted-foreground">
        Powered by Aroma Digital Catalogue Platform
      </footer>
    </div>
  );
}

export default function PublicStorePage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-background p-8 flex items-center justify-center text-muted-foreground text-sm">
          Loading store...
        </div>
      }
    >
      <StoreContent />
    </React.Suspense>
  );
}
