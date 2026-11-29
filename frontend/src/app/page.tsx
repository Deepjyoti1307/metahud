"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";
import { LiquidMetalButton } from "@/components/ui";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { UniversalFooter } from "@/components/landing/UniversalFooter";
import { StickySectionCards } from "@/components/landing/StickySectionCards";
import ReactLenis from "lenis/react";

export default function HomePage() {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.05,            // 50% smoother inertial damping
        duration: 1.5,         // Silkier deceleration curve
        smoothWheel: true,     // Ultra-smooth mousewheel interpolation
        wheelMultiplier: 0.85, // Smooth notches
        touchMultiplier: 1.5,
        infinite: false,
      }}
    >
      <main className="bg-[#09090b] text-[#fafafa] selection:bg-purple-500/30 selection:text-purple-200">
        <LandingHeader />

        {/* ─────────────────────────────────────────────────────────────
            1. STRETCHED CENTRESTAGED HERO SECTION (FULL SCREEN)
               With interactive 3D WaveGrid ripple canvas in background
            ───────────────────────────────────────────────────────────── */}
        <section className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-6 pt-24 pb-20 text-center">
          {/* Interactive 3D Wave Grid ripple canvas */}
          <div className="absolute inset-0" aria-hidden="true">
            <WaveGridBackground
              colorBase="#0a0a0c"
              colorHigh="#581c87"
              gridSize={44}
              cubeHeight={0.38}
              waveAmplitude={0.24}
              waveMaxHeight={0.28}
              autoAnimate
              vignette
              className="opacity-60"
            />
            <div className="absolute inset-0 bg-[radial-gradient(100%_80%_at_50%_45%,transparent_0%,rgba(9,9,11,0.55)_50%,#09090b_100%)] pointer-events-none" />
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#09090b] via-[#09090b]/70 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#09090b] to-transparent pointer-events-none" />
          </div>

          {/* Stretched Centrestaged Typography & Dual Liquid Metal CTAs */}
          <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center">
            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl lg:text-[5rem] leading-[1.06] tracking-tight text-white">
              Catalogues that{" "}
              <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-violet-200 to-indigo-300">
                read like a store.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-zinc-400">
              One platform across merchant acquisition, sales attribution,
              catalogue publishing, and subscription management — so every
              product is found, sold, and remembered.
            </p>

            {/* Two buttons with exact same LiquidMetalButton UI */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link href="/signup">
                <LiquidMetalButton
                  icon={<ArrowRight className="w-4 h-4 text-purple-300" />}
                  metalConfig={{
                    colorBack: "#3b82f6",
                    colorTint: "#93c5fd",
                  }}
                  size="md"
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
                  size="md"
                >
                  Sign in
                </LiquidMetalButton>
              </Link>
            </div>
          </div>

          {/* Scroll Indicator Prompt */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-zinc-500 text-xs font-mono tracking-widest uppercase pointer-events-none">
            <span className="text-[10px] tracking-[0.2em] opacity-75">Scroll to explore</span>
            <div className="flex h-8 w-5 items-start justify-center rounded-full border border-white/20 p-1">
              <div className="h-1.5 w-1 rounded-full bg-purple-400 animate-bounce" />
            </div>
          </div>
        </section>

        {/* ─────────────────────────────────────────────────────────────
            2. SCROLL ANIMATION SECTION: ABOUT, FEATURES & PRICING
               (Apple-style glassmorphic card deck with zero photos)
            ───────────────────────────────────────────────────────────── */}
        <section className="relative w-full bg-[#09090b] pt-6 pb-20">
          <StickySectionCards>
            {/* ── CARD 1: ABOUT ────────────────────────────────────── */}
            <div id="about" className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-purple-400">
                    01 / About Aroma
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    Platform Overview
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl text-white tracking-tight">
                  A bespoke digital storefront engine for tactile commerce.
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-3xl">
                  Aroma elevates standard e-commerce catalogues into tailored digital showcases.
                  From high-density inventory management to real-time visual customizers, every detail is engineered for speed, brand precision, and scale.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <span className="text-[10px] font-mono text-purple-400 block mb-1.5">01 / ARCHITECTURE</span>
                  <h3 className="text-sm sm:text-base font-semibold text-white mb-1">Decoupled Performance</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Independent Next.js presentation layer communicating with an Express REST backend for seamless cross-origin scalability.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <span className="text-[10px] font-mono text-purple-400 block mb-1.5">02 / VISUAL IDENTITY</span>
                  <h3 className="text-sm sm:text-base font-semibold text-white mb-1">Live Theme Isolation</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Preview color palettes, typography, banners, and grid density in real-time. Changes remain safely in draft until published.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <span className="text-[10px] font-mono text-purple-400 block mb-1.5">03 / GOVERNANCE</span>
                  <h3 className="text-sm sm:text-base font-semibold text-white mb-1">Role Isolation & Attribution</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Dedicated workspaces for Platform Admins, Sales Partners, and Merchant Staff with granular RBAC and immutable audit logs.
                  </p>
                </div>
              </div>
            </div>

            {/* ── CARD 2: FEATURES ─────────────────────────────────── */}
            <div id="features" className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-purple-400">
                    02 / Platform Capabilities
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    Core Features
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl text-white tracking-tight">
                  Everything required to manage, style, and scale.
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 max-w-2xl">
                  Built to handle thousands of inventory items with real-time editing and partner tracking.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-5">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <h4 className="text-xs sm:text-sm font-semibold text-white mb-1">High-Capacity Catalog</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Optimized database indexing supporting thousands of products with instantaneous search and SKU normalization.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <h4 className="text-xs sm:text-sm font-semibold text-white mb-1">Live Theme Customizer</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Granular control over primary accents, typography, density layouts, and broadcast announcements.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <h4 className="text-xs sm:text-sm font-semibold text-white mb-1">Bulk CSV & XLSX Engine</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Stream ingestion with idempotency: create, update, or skip records with line-by-line validation.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <h4 className="text-xs sm:text-sm font-semibold text-white mb-1">Partner & Sales Attribution</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Dedicated referral links, lead reassignment, and platform audit history tracking high-privilege transitions.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <h4 className="text-xs sm:text-sm font-semibold text-white mb-1">Media & Photo Quotas</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Tiered asset management enforcing photo limits based on subscription levels with public streaming endpoints.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06] hover:border-white/[0.16] transition-all duration-300">
                  <h4 className="text-xs sm:text-sm font-semibold text-white mb-1">Lifecycle Payment Machine</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Deterministic state transitions handling active, past due, renewal retry, and end-of-period cancellations.
                  </p>
                </div>
              </div>
            </div>

            {/* ── CARD 3: PRICING ──────────────────────────────────── */}
            <div id="pricing" className="flex h-full flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-purple-400">
                    03 / Transparent Pricing
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    Plans & Billing
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl text-white tracking-tight">
                  Transparent plans tailored for growth.
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 max-w-2xl">
                  Upgrade or cancel at any time. All plans include full multi-tenant isolation and secure hosting.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5 items-stretch">
                {/* Starter Tier */}
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 flex flex-col justify-between backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">Starter Plan</span>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-2xl sm:text-3xl font-bold text-white">$49</span>
                      <span className="text-xs text-zinc-500">/ month</span>
                    </div>

                    <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Up to 1,000 Catalog Products</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>2 Photos per product quota</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Standard Catalogue theme</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>CSV Bulk import support</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-6">
                    <Link href="/signup">
                      <LiquidMetalButton
                        icon={<ArrowRight className="w-3.5 h-3.5 text-purple-300" />}
                        metalConfig={{ colorBack: "#3b82f6", colorTint: "#93c5fd" }}
                        size="sm"
                      >
                        Get started with Starter
                      </LiquidMetalButton>
                    </Link>
                  </div>
                </div>

                {/* Pro Tier */}
                <div className="relative rounded-2xl border border-purple-500/40 bg-gradient-to-b from-purple-950/20 to-white/[0.03] p-6 flex flex-col justify-between backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_40px_-10px_rgba(168,85,247,0.25)]">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-purple-400">Pro Plan</span>
                      <span className="rounded-full border border-purple-500/40 bg-purple-600 px-2.5 py-0.5 text-[10px] font-medium text-white">
                        Most Popular
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-2xl sm:text-3xl font-bold text-white">$199</span>
                      <span className="text-xs text-zinc-500">/ month</span>
                    </div>

                    <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Unlimited Catalog Products (4,500+ scale)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Unlimited High-Res Media per product</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>Bespoke Theme Engine & Live CSS Styling</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span>CSV + XLSX Full Bulk Ingestion Engine</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-6">
                    <Link href="/signup">
                      <LiquidMetalButton
                        icon={<ArrowRight className="w-3.5 h-3.5 text-purple-300" />}
                        metalConfig={{ colorBack: "#3b82f6", colorTint: "#93c5fd" }}
                        size="sm"
                      >
                        Upgrade to Pro
                      </LiquidMetalButton>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </StickySectionCards>
        </section>

        {/* ─────────────────────────────────────────────────────────────
            3. ULTIMATE UNIVERSAL FOOTER (SUPERIMPOSED DIRECTORY ON ASCII ART)
            ───────────────────────────────────────────────────────────── */}
        <UniversalFooter />
      </main>
    </ReactLenis>
  );
}
