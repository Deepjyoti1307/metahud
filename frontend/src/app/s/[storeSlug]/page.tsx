"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import { MessageSquare, Check, Sparkles } from "lucide-react";
import { StoreHeader } from "@/components/storefront/StoreHeader";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { Skeleton, Dialog, Input, Label, Textarea, Button } from "@/components/ui";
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

  // Customer Feedback state
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [feedbackName, setFeedbackName] = React.useState("");
  const [feedbackPhone, setFeedbackPhone] = React.useState("");
  const [feedbackMessage, setFeedbackMessage] = React.useState("");
  const [feedbackBusy, setFeedbackBusy] = React.useState(false);
  const [feedbackSent, setFeedbackSent] = React.useState(false);

  async function handleSendFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackMessage.trim() || !storeSlug) return;
    setFeedbackBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/public/stores/${storeSlug}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: feedbackName.trim(),
          phone: feedbackPhone.trim(),
          message: feedbackMessage.trim(),
        }),
      });
      if (res.ok) {
        setFeedbackSent(true);
        setTimeout(() => {
          setFeedbackOpen(false);
          setFeedbackSent(false);
          setFeedbackName("");
          setFeedbackPhone("");
          setFeedbackMessage("");
        }, 2000);
      } else {
        alert("Could not send feedback. Please try again.");
      }
    } catch (err) {
      console.error("Feedback error:", err);
      alert("Failed to send message.");
    } finally {
      setFeedbackBusy(false);
    }
  }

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
    <div className={`min-h-screen bg-[#09090b] text-[#fafafa] flex flex-col ${fontClass}`}>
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

      {/* Banner Text (Live Theme) */}
      {publishedTheme?.bannerText && (
        <div
          className="border-b border-white/[0.08] py-10 px-4 text-center space-y-2 relative overflow-hidden"
          style={{
            background: publishedTheme.primaryColor
              ? `linear-gradient(180deg, ${publishedTheme.primaryColor}22 0%, transparent 100%)`
              : "linear-gradient(180deg, rgba(109,40,217,0.12) 0%, transparent 100%)",
          }}
        >
          <div className="max-w-4xl mx-auto">
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
              {publishedTheme.bannerText}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400">
              Tactile digital storefront seeded with 4,500+ SKUs and live multi-category collections.
            </p>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 w-full">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-2xl bg-zinc-900/60" />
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

      {/* Storefront Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0c0c11] py-8 text-xs text-zinc-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 {store?.name ?? "Demo Furniture"}. All rights reserved.</p>
          <p className="font-mono text-zinc-400">
            Powered by Aroma Digital Catalogue Platform • 1.91ms Query Engine
          </p>
        </div>
      </footer>

      {/* Floating Customer Inquiry Button */}
      <div className="fixed bottom-6 right-6 z-30">
        <button
          onClick={() => setFeedbackOpen(true)}
          className="group flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-600/90 hover:bg-purple-600 px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-[0_10px_25px_rgba(168,85,247,0.4)] hover:scale-105 transition-all duration-300"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Inquire / Contact Store</span>
        </button>
      </div>

      {/* Customer Feedback Modal */}
      <Dialog
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        title={`Contact ${store?.name ?? "Store"}`}
      >
        {feedbackSent ? (
          <div className="p-6 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 mb-3">
              <Check className="h-6 w-6" />
            </div>
            <p className="font-semibold text-emerald-400 text-base">Message Delivered!</p>
            <p className="text-xs text-zinc-400">
              The merchant has received your inquiry in their staff inbox and will follow up shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendFeedback} className="space-y-4">
            <p className="text-xs text-zinc-400">
              Have questions about items, custom dimensions, or availability? Send a message directly to the merchant.
            </p>

            <div className="space-y-1.5">
              <Label htmlFor="fb-name">Your Name (Optional)</Label>
              <Input
                id="fb-name"
                placeholder="e.g. Eleanor Vance"
                value={feedbackName}
                onChange={(e) => setFeedbackName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fb-phone">Phone / Email (Optional)</Label>
              <Input
                id="fb-phone"
                placeholder="e.g. +1 (555) 019-2834"
                value={feedbackPhone}
                onChange={(e) => setFeedbackPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fb-msg">Your Message (Required)</Label>
              <Textarea
                id="fb-msg"
                required
                rows={3}
                placeholder="Ask about product pricing, materials, or custom orders..."
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" type="button" onClick={() => setFeedbackOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={feedbackBusy || !feedbackMessage.trim()}>
                {feedbackBusy ? "Sending..." : "Send Message"}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export default function PublicStorePage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-[#09090b] p-8 flex items-center justify-center text-zinc-500 text-sm font-mono">
          Loading store...
        </div>
      }
    >
      <StoreContent />
    </React.Suspense>
  );
}
