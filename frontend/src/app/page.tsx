"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";
import { LiquidMetalButton } from "@/components/ui";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { UniversalFooter } from "@/components/landing/UniversalFooter";

export default function HomePage() {
  return (
    <main className="bg-[#09090b] text-[#fafafa] selection:bg-purple-500/30 selection:text-purple-200">
      <LandingHeader />

      {/* ─────────────────────────────────────────────────────────────
          1. HERO SECTION (CENTRESTAGED)
          ───────────────────────────────────────────────────────────── */}
      <section className="relative flex min-h-[92vh] flex-col items-center justify-center overflow-hidden text-center px-6 pt-32 pb-20">
        {/* Ambient background texture */}
        <div className="absolute inset-0" aria-hidden="true">
          <WaveGridBackground
            colorBase="#0a0a0c"
            colorHigh="#581c87"
            gridSize={48}
            cubeHeight={0.4}
            waveAmplitude={0.25}
            waveMaxHeight={0.28}
            autoAnimate
            vignette
            className="opacity-50"
          />
          <div className="absolute inset-0 bg-[radial-gradient(100%_80%_at_50%_40%,transparent_0%,rgba(9,9,11,0.5)_50%,#09090b_100%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#09090b] via-[#09090b]/70 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#09090b] to-transparent" />
        </div>

        {/* Centrestaged Content */}
        <div className="relative z-10 mx-auto flex w-full max-w-[960px] flex-col items-center justify-center">
          <h1 className="font-display text-4xl leading-[1.08] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-[5.5rem]">
            Catalogues that
            <span className="block italic text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-violet-300 to-indigo-300">
              read like a store.
            </span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            One platform across merchant acquisition, sales attribution,
            catalogue publishing, and subscription management — so every
            product is found, sold, and remembered.
          </p>

          {/* Two buttons with exact same LiquidMetalButton UI */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
            <Link href="/signup">
              <LiquidMetalButton
                icon={<ArrowRight className="w-4 h-4 text-purple-300" />}
                metalConfig={{
                  colorBack: "#3b82f6",
                  colorTint: "#93c5fd",
                }}
              >
                Create a store
              </LiquidMetalButton>
            </Link>

            <Link href="/login">
              <LiquidMetalButton
                icon={<ArrowRight className="w-4 h-4 text-purple-300" />}
                metalConfig={{
                  colorBack: "#3b82f6",
                  colorTint: "#93c5fd",
                }}
              >
                Sign in
              </LiquidMetalButton>
            </Link>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          2. ABOUT SECTION
          ───────────────────────────────────────────────────────────── */}
      <section id="about" className="relative z-10 border-t border-white/[0.08] py-24 px-6 md:px-10">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-purple-400 mb-3">About Aroma</p>
            <h2 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
              A bespoke digital storefront engine for tactile commerce.
            </h2>
            <p className="mt-4 text-base text-zinc-400 leading-relaxed">
              Aroma elevates standard e-commerce catalogues into tailored digital showcases.
              From high-density inventory management to real-time visual customizers, every detail is engineered for speed, brand precision, and scale.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-8">
              <span className="text-xs font-mono text-purple-400 block mb-3">01 / ARCHITECTURE</span>
              <h3 className="text-lg font-semibold text-white mb-2">Decoupled Performance</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Independent Next.js presentation layer communicating with a resilient Express REST backend, ensuring seamless cross-origin scalability and instant updates.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-8">
              <span className="text-xs font-mono text-purple-400 block mb-3">02 / VISUAL IDENTITY</span>
              <h3 className="text-lg font-semibold text-white mb-2">Live Theme Isolation</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Preview color palettes, typography, banners, and grid density in real-time. Changes remain safely in draft until explicitly published.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-8">
              <span className="text-xs font-mono text-purple-400 block mb-3">03 / GOVERNANCE</span>
              <h3 className="text-lg font-semibold text-white mb-2">Role Isolation & Attribution</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Separate workspaces for Platform Admins, Sales Partners, and Merchant Staff with granular RBAC permissions and immutable audit logs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. FEATURES SECTION
          ───────────────────────────────────────────────────────────── */}
      <section id="features" className="relative z-10 border-t border-white/[0.08] py-24 px-6 md:px-10 bg-zinc-950/50">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-purple-400 mb-3">Core Features</p>
            <h2 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
              Everything required to manage, style, and scale.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 p-6 hover:border-purple-500/30 transition-all">
              <h4 className="text-base font-semibold text-white mb-2">High-Capacity Catalog</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Optimized database indexing supporting thousands of products with instantaneous search, SKU normalization, and category organization.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 p-6 hover:border-purple-500/30 transition-all">
              <h4 className="text-base font-semibold text-white mb-2">Live Theme Customizer</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Granular control over primary accents, typography, density layouts, and broadcast announcements with zero layout shift.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 p-6 hover:border-purple-500/30 transition-all">
              <h4 className="text-base font-semibold text-white mb-2">Bulk CSV & XLSX Engine</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Stream ingestion with idempotency: create, update, or skip existing records with line-by-line validation summaries.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 p-6 hover:border-purple-500/30 transition-all">
              <h4 className="text-base font-semibold text-white mb-2">Partner & Sales Attribution</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Dedicated referral links, lead assignment reassignment, and platform audit history tracking high-privilege transitions.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 p-6 hover:border-purple-500/30 transition-all">
              <h4 className="text-base font-semibold text-white mb-2">Media & Photo Quotas</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Tiered asset management enforcing photo limits based on merchant subscription levels with public streaming endpoints.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/30 p-6 hover:border-purple-500/30 transition-all">
              <h4 className="text-base font-semibold text-white mb-2">Lifecycle Payment Machine</h4>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Deterministic subscription state transitions handling active, past due, renewal retry, and end-of-period cancellations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. PRICING SECTION
          ───────────────────────────────────────────────────────────── */}
      <section id="pricing" className="relative z-10 border-t border-white/[0.08] py-24 px-6 md:px-10">
        <div className="max-w-[1000px] mx-auto">
          <div className="text-center max-w-xl mx-auto mb-16">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-purple-400 mb-3">Simple Pricing</p>
            <h2 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
              Transparent plans tailored for growth.
            </h2>
            <p className="mt-3 text-sm text-zinc-400">
              Upgrade or cancel at any time. All plans include full multi-tenant isolation and secure hosting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {/* Starter Tier */}
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-8 flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">Starter</span>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-white">$49</span>
                  <span className="text-sm text-zinc-500">/ month</span>
                </div>
                <p className="mt-3 text-sm text-zinc-400">
                  Ideal for emerging boutique merchants launching their first digital catalogue.
                </p>

                <ul className="mt-8 space-y-3.5 text-sm text-zinc-300">
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Up to 1,000 Catalog Products</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>2 Photos per product quota</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Standard Catalogue theme</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>CSV Bulk import support</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Customer storefront feedback inbox</span>
                  </li>
                </ul>
              </div>

              <div className="mt-10">
                <Link href="/signup">
                  <LiquidMetalButton
                    icon={<ArrowRight className="w-4 h-4 text-purple-300" />}
                    metalConfig={{
                      colorBack: "#3b82f6",
                      colorTint: "#93c5fd",
                    }}
                  >
                    Get started with Starter
                  </LiquidMetalButton>
                </Link>
              </div>
            </div>

            {/* Pro Tier */}
            <div className="relative rounded-2xl border border-purple-500/40 bg-gradient-to-b from-purple-950/20 to-zinc-900/60 p-8 flex flex-col justify-between shadow-[0_0_50px_-12px_rgba(168,85,247,0.2)]">
              <div className="absolute -top-3 right-6 rounded-full border border-purple-500/40 bg-purple-600 px-3 py-0.5 text-[11px] font-medium text-white shadow-lg">
                Most Popular
              </div>

              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-purple-400">Pro</span>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-white">$199</span>
                  <span className="text-sm text-zinc-500">/ month</span>
                </div>
                <p className="mt-3 text-sm text-zinc-400">
                  Built for scaling retail brands and high-volume multi-category storefronts.
                </p>

                <ul className="mt-8 space-y-3.5 text-sm text-zinc-300">
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Unlimited Catalog Products (4,500+ scale)</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Unlimited High-Res Media per product</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Custom Theme Engine & Live CSS Styling</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>CSV + XLSX Full Bulk Ingestion Engine</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Staff Team RBAC & Role Isolation</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Dedicated Partner & Sales Attribution</span>
                  </li>
                </ul>
              </div>

              <div className="mt-10">
                <Link href="/signup">
                  <LiquidMetalButton
                    icon={<ArrowRight className="w-4 h-4 text-purple-300" />}
                    metalConfig={{
                      colorBack: "#3b82f6",
                      colorTint: "#93c5fd",
                    }}
                  >
                    Upgrade to Pro
                  </LiquidMetalButton>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. FOOTER
          ───────────────────────────────────────────────────────────── */}
      <UniversalFooter />
    </main>
  );
}
