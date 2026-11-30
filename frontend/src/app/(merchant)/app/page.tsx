"use client";

import * as React from "react";
import Link from "next/link";
import {
  Package,
  FolderTree,
  UploadCloud,
  Palette,
  ExternalLink,
  ArrowRight,
  Layers,
  Database,
  ShieldCheck,
} from "lucide-react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api-client";
import type { BillingDetailsDTO, CategoryDTO, Paginated, ProductDTO, ThemeDTO } from "@aroma/shared";

/** Pulsing placeholder shown while a live metric is loading. */
function MetricSkeleton() {
  return <div className="h-8 w-20 animate-pulse rounded-md bg-white/[0.06]" />;
}

export default function MerchantPage() {
  const { user, memberships, activeMerchantId, can } = useAuth();
  const active = activeMerchantId
    ? memberships.find((m) => m.merchantId === activeMerchantId)
    : memberships[0];
  const storeSlug = active?.merchant?.slug ?? "furniture";
  const storeName = active?.merchant?.name ?? "Demo Furniture";

  // Live metrics — all four cards read real endpoints, keyed to the active store.
  const [productTotal, setProductTotal] = React.useState<number | null>(null);
  const [categoryCount, setCategoryCount] = React.useState<number | null>(null);
  const [theme, setTheme] = React.useState<ThemeDTO | null>(null);
  const [billing, setBilling] = React.useState<BillingDetailsDTO | null>(null);

  // Whether this user may read theme / billing at all (staff are denied both
  // — firing these fetches would just log 403s in the console).
  const canReadTheme = can("THEME_MANAGE");
  const canReadBilling = can("BILLING_READ");

  React.useEffect(() => {
    let cancelled = false;
    setProductTotal(null);
    setCategoryCount(null);
    setTheme(null);
    setBilling(null);

    if (!activeMerchantId) return;

    // Pass the merchant id explicitly: on first mount the api-client's
    // module-level merchant var can still be null (auth context hydrates
    // first), and a missing x-merchant-id header is a 400 from the backend.
    api<Paginated<ProductDTO>>("/api/catalog/products?pageSize=1", {
      merchantId: activeMerchantId,
    })
      .then((res) => { if (!cancelled) setProductTotal(res.total); })
      .catch(() => { if (!cancelled) setProductTotal(0); });

    api<{ ok: boolean; data: CategoryDTO[] }>("/api/catalog/categories", {
      merchantId: activeMerchantId,
    })
      .then((res) => { if (!cancelled) setCategoryCount(res.data.length); })
      .catch(() => { if (!cancelled) setCategoryCount(0); });

    if (canReadTheme) {
      api<{ ok: boolean; data: ThemeDTO }>("/api/theme/draft", {
        merchantId: activeMerchantId,
      })
        .then((res) => { if (!cancelled) setTheme(res.data); })
        .catch(() => {});
    }

    if (canReadBilling) {
      api<{ ok: boolean; data: BillingDetailsDTO }>("/api/billing/subscription", {
        merchantId: activeMerchantId,
      })
        .then((res) => { if (!cancelled) setBilling(res.data); })
        .catch(() => {});
    }

    return () => { cancelled = true; };
  }, [activeMerchantId, canReadTheme, canReadBilling]);

  const themeCard = React.useMemo(() => {
    if (!theme) return { value: <MetricSkeleton />, sub: " " };
    const state = theme.published ? "Published" : "Draft";
    const cfg = theme.published ?? theme.draft;
    return {
      value: state,
      sub: `${cfg.gridColumns}-col ${cfg.density} grid`,
    };
  }, [theme]);

  const planCard = React.useMemo(() => {
    if (!billing) return { value: <MetricSkeleton />, sub: " " };
    return {
      value: billing.subscription.planName,
      sub: `${billing.subscription.status.replace(/_/g, " ").toLowerCase()} · ${billing.subscription.billingInterval.toLowerCase()}`,
    };
  }, [billing]);

  return (
    <RequireAuth>
      <Shell title="Store Studio Hub">
        <div className="space-y-8">
          {/* ── 1. WELCOME HERO BANNER ──────────────────────────────── */}
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-r from-purple-950/30 via-zinc-900/60 to-zinc-950/80 p-6 sm:p-8 md:p-10 backdrop-blur-2xl shadow-2xl">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-purple-600/15 blur-[100px] pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-mono text-purple-300 mb-3">
                  <span>Merchant Studio Hub</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-white">
                  {storeName}
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                  Manage catalogue scale, real-time visual customizers, bulk stream imports, and storefront branding.
                </p>
              </div>

              {/* View Live Store Button */}
              <Link
                href={`/s/${storeSlug}`}
                target="_blank"
                className="group inline-flex items-center gap-2.5 rounded-2xl border border-purple-500/40 bg-purple-600/20 px-5 py-3 text-xs sm:text-sm font-medium text-purple-200 hover:bg-purple-600/30 hover:border-purple-500/60 transition-all duration-300 shadow-[0_0_25px_rgba(168,85,247,0.2)] shrink-0"
              >
                <span>Preview Public Storefront</span>
                <ExternalLink className="h-4 w-4 text-purple-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            </div>
          </div>

          {/* ── 2. LIVE METRICS ─────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Catalog Inventory</span>
                <Package className="h-4 w-4 text-purple-400" />
              </div>
              {productTotal === null ? (
                <MetricSkeleton />
              ) : (
                <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                  {productTotal.toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">Active SKUs in your store</p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Collections</span>
                <FolderTree className="h-4 w-4 text-blue-400" />
              </div>
              {categoryCount === null ? (
                <MetricSkeleton />
              ) : (
                <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                  {categoryCount}
                </p>
              )}
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">Top-level categories</p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Theme Boundary</span>
                <Palette className="h-4 w-4 text-emerald-400" />
              </div>
              {!canReadTheme ? (
                <>
                  <p className="text-2xl sm:text-3xl font-display font-bold text-zinc-500">Restricted</p>
                  <p className="text-[11px] text-zinc-500 mt-1 font-mono">Requires THEME_MANAGE</p>
                </>
              ) : theme ? (
                <>
                  <p className={`text-2xl sm:text-3xl font-display font-bold ${theme.published ? "text-emerald-400" : "text-amber-400"}`}>
                    {themeCard.value}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1 font-mono">{themeCard.sub}</p>
                </>
              ) : (
                <MetricSkeleton />
              )}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Storage Plan</span>
                <ShieldCheck className="h-4 w-4 text-purple-400" />
              </div>
              {!canReadBilling ? (
                <>
                  <p className="text-2xl sm:text-3xl font-display font-bold text-zinc-500">Restricted</p>
                  <p className="text-[11px] text-zinc-500 mt-1 font-mono">Requires BILLING_READ</p>
                </>
              ) : billing ? (
                <>
                  <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                    {planCard.value}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1 font-mono">{planCard.sub}</p>
                </>
              ) : (
                <MetricSkeleton />
              )}
            </div>
          </div>

          {/* ── 3. WORKSPACE PORTALS ───────────────────────────────── */}
          <div>
            <h2 className="text-xs font-mono uppercase tracking-[0.2em] text-zinc-400 mb-4">
              Workspace Modules
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Module 1: Catalog */}
              <Link
                href="/app/catalog"
                className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-300 group-hover:scale-105 transition-transform">
                    <Package className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-purple-300 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-purple-200 transition-colors">
                  Product Catalogue
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Browse, search, and manage your inventory with SKU normalization and price controls.
                </p>
              </Link>

              {/* Module 2: Bulk Imports */}
              <Link
                href="/app/imports"
                className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-300 group-hover:scale-105 transition-transform">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-blue-300 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-blue-200 transition-colors">
                  Bulk Ingestion Engine
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Stream-process CSV and XLSX product catalogs with idempotency, validation, and error reporting.
                </p>
              </Link>

              {/* Module 3: Live Theme Customizer */}
              <Link
                href="/app/theme"
                className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 group-hover:scale-105 transition-transform">
                    <Palette className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-emerald-300 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-emerald-200 transition-colors">
                  Live Theme Customizer
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Preview palettes, font families, announcement banners, and layout density before publishing.
                </p>
              </Link>

              {/* Module 4: Categories */}
              <Link
                href="/app/categories"
                className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-300 group-hover:scale-105 transition-transform">
                    <FolderTree className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-zinc-200 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-zinc-200 transition-colors">
                  Categories & Hierarchy
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Organize merchandise into parent categories and subcategories for public navigation filtering.
                </p>
              </Link>

              {/* Module 5: Media & Storage */}
              <Link
                href="/app/media"
                className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-300 group-hover:scale-105 transition-transform">
                    <Layers className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-zinc-200 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-zinc-200 transition-colors">
                  Media & Asset Quotas
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Manage product image assets and verify photo storage limits enforced by current subscription tier.
                </p>
              </Link>

              {/* Module 6: Billing & Subscription */}
              <Link
                href="/app/billing"
                className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-300 group-hover:scale-105 transition-transform">
                    <Database className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-zinc-200 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-zinc-200 transition-colors">
                  Subscription Lifecycle
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Simulate plan upgrades, renewal grace periods, past due retries, and cancellation state machine.
                </p>
              </Link>
            </div>
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
