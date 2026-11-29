"use client";

import Link from "next/link";
import { 
  ArrowRight, 
  ArrowUpRight, 
  ShieldCheck, 
  Layers, 
  Sparkles, 
  FileSpreadsheet, 
  Palette, 
  Users, 
  Zap, 
  Database,
  Store,
  UserCheck
} from "lucide-react";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";
import { LiquidMetalButton } from "@/components/ui";
import { StickyCard002 } from "@/components/ui/sticky-card-002";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { UniversalFooter } from "@/components/landing/UniversalFooter";
import ReactLenis from "lenis/react";

const CAPABILITIES = [
  { n: "01", label: "Merchant acquisition", desc: "Automated onboarding, custom subdomains, and instant tenant creation." },
  { n: "02", label: "Sales attribution", desc: "Permanent rep token attribution with immutable platform audit trails." },
  { n: "03", label: "Catalogue publishing", desc: "Scale engine powering 4,500+ SKUs with sub-2ms query performance." },
  { n: "04", label: "Dynamic theming", desc: "Real-time draft vs. published boundary with custom typography & palettes." },
];

const SHOWCASE_CARDS = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=80",
    alt: "Nordic Minimalist Sofa — Emerald Velvet Edition",
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80",
    alt: "Sculptural Ochre Armchair & Ambient Studio",
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80",
    alt: "Monochrome Concrete Living Architecture",
  },
  {
    id: 4,
    image: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80",
    alt: "Warm Minimalist Bedroom with Linen Accents",
  },
  {
    id: 5,
    image: "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=1200&q=80",
    alt: "Solid White Oak Dining Set & Ceramic Decor",
  },
];

const DEMO_PERSONAS = [
  {
    role: "Main Admin",
    email: "admin@aroma.com",
    badge: "Platform Governance",
    desc: "Oversee all merchants, enforce status overrides, and inspect immutable sales audit trails.",
    color: "from-purple-500/20 to-indigo-500/10 border-purple-500/30 text-purple-300",
    href: "/login?email=admin@aroma.com",
  },
  {
    role: "Merchant A Owner",
    email: "merchant.a@aroma.com",
    badge: "Demo Furniture (Pro)",
    desc: "Scale store loaded with 4,500 active products, bulk CSV/XLSX imports, and theme editor.",
    color: "from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-300",
    href: "/login?email=merchant.a@aroma.com",
  },
  {
    role: "Merchant B Owner",
    email: "merchant.b@aroma.com",
    badge: "Demo Living (Starter)",
    desc: "Starter tier merchant enforcing plan entitlements (strict 2-photo per product limit).",
    color: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300",
    href: "/login?email=merchant.b@aroma.com",
  },
  {
    role: "Staff Member",
    email: "staff@aroma.com",
    badge: "Catalog Contributor",
    desc: "Catalog read/write privileges with default-deny billing isolation.",
    color: "from-amber-500/20 to-yellow-500/10 border-amber-500/30 text-amber-300",
    href: "/login?email=staff@aroma.com",
  },
  {
    role: "Sales Admin",
    email: "sales@aroma.com",
    badge: "Sales Leadership",
    desc: "Manage sales reps, monitor team conversion metrics, and reassign merchant follow-up queues.",
    color: "from-rose-500/20 to-pink-500/10 border-rose-500/30 text-rose-300",
    href: "/login?email=sales@aroma.com",
  },
  {
    role: "Sales Rep A",
    email: "repa@aroma.com",
    badge: "Field Rep A",
    desc: "Unique referral token (rep-a-demo-token) with permanent attribution credit.",
    color: "from-indigo-500/20 to-sky-500/10 border-indigo-500/30 text-indigo-300",
    href: "/login?email=repa@aroma.com",
  },
  {
    role: "Sales Rep B",
    email: "repb@aroma.com",
    badge: "Field Rep B",
    desc: "Assigned follow-up pipeline rep demonstrating split credit vs. operational ownership.",
    color: "from-violet-500/20 to-fuchsia-500/10 border-violet-500/30 text-violet-300",
    href: "/login?email=repb@aroma.com",
  },
];

export default function HomePage() {
  return (
    <main className="bg-[#09090b] text-[#fafafa] selection:bg-purple-500/30 selection:text-purple-200">
      <LandingHeader />

      {/* ─────────────────────────────────────────────────────────────
          1. HERO SECTION
          ───────────────────────────────────────────────────────────── */}
      <section className="relative flex min-h-[92vh] flex-col overflow-hidden justify-center">
        {/* Background Ambient Textures */}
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
          {/* Radial mask for type contrast */}
          <div className="absolute inset-0 bg-[radial-gradient(100%_80%_at_30%_35%,transparent_0%,rgba(9,9,11,0.5)_45%,#09090b_100%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#09090b] via-[#09090b]/70 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#09090b] to-transparent" />
        </div>

        {/* Content Container */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-center px-6 pb-12 pt-36 md:px-10">
          <div className="grid grid-cols-12 items-center gap-x-8 gap-y-12">
            
            {/* Left Headline & CTAs */}
            <div className="col-span-12 lg:col-span-7">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3.5 py-1 text-xs font-mono text-purple-300">
                <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-pulse" />
                Decoupled Multi-tenant Architecture
              </div>

              <h1 className="font-display text-4xl leading-[1.05] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-[5.25rem]">
                Catalogues that
                <span className="block italic text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-violet-300 to-indigo-300">
                  read like a store.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                The enterprise digital catalogue engine powering 4,500+ SKUs with sub-2ms query times. 
                Complete with deterministic bulk imports, real-time theme design, sales attribution, and payment state machines.
              </p>

              {/* Action buttons */}
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link href="/signup">
                  <LiquidMetalButton
                    icon={<ArrowRight className="w-4 h-4 text-purple-300" />}
                    metalConfig={{
                      colorBack: "#3b82f6",
                      colorTint: "#c084fc",
                    }}
                  >
                    Create a store
                  </LiquidMetalButton>
                </Link>

                <Link
                  href="#personas"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium text-zinc-300 transition-all hover:bg-white/[0.08] hover:text-white hover:border-white/20"
                >
                  <Users className="w-4 h-4 text-purple-400" />
                  Explore 7 Demo Personas
                </Link>
              </div>

              {/* Performance indicators */}
              <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-white/[0.07] pt-6 text-xs font-mono text-zinc-500">
                <div className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>1.91ms DB Execution Time</span>
                </div>
                <div className="flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-blue-400" />
                  <span>4,500 Seeded Products</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>100% RBAC Isolation</span>
                </div>
              </div>
            </div>

            {/* Right Capability Index Rail */}
            <div className="col-span-12 lg:col-span-5 lg:pl-6">
              <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6 backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-2">
                  <span className="text-xs uppercase tracking-widest text-zinc-400 font-mono">Platform Pillars</span>
                  <span className="text-[11px] font-mono text-purple-400">METAHUD DAY 1-5</span>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {CAPABILITIES.map((c) => (
                    <div key={c.n} className="group py-4 transition-colors">
                      <div className="flex items-baseline gap-3">
                        <span className="font-display text-sm font-semibold italic text-purple-400">
                          {c.n}
                        </span>
                        <h4 className="text-sm font-medium text-zinc-200 group-hover:text-white transition">
                          {c.label}
                        </h4>
                      </div>
                      <p className="mt-1 pl-7 text-xs text-zinc-400 leading-relaxed">
                        {c.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          2. PLATFORM CAPABILITIES GRID
          ───────────────────────────────────────────────────────────── */}
      <section id="capabilities" className="relative z-10 border-t border-white/[0.08] py-24 px-6 md:px-10 max-w-[1360px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-purple-400 mb-3">Enterprise Architectural Core</p>
          <h2 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
            Engineered for high-volume commerce & multi-tier governance.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Feature 1 */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-6 hover:border-purple-500/30 transition-all group">
            <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-5 group-hover:scale-110 transition-transform">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">4,500 SKU Catalog Engine</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              PostgreSQL index-optimized search & category filtering. Measured at 1.91ms planning & execution time.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-6 hover:border-purple-500/30 transition-all group">
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-5 group-hover:scale-110 transition-transform">
              <Palette className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Draft vs. Published Theming</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Zero-flicker live storefront theme customizer with strict draft boundary isolation and public versioning.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-6 hover:border-purple-500/30 transition-all group">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5 group-hover:scale-110 transition-transform">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Deterministic Bulk Imports</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Stream-processed CSV & XLSX ingestion engine with automated category creation and line-level error audit.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-6 hover:border-purple-500/30 transition-all group">
            <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-5 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Sales Attribution & Audit</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Permanent referral tracking, lead assignment reassignment, and immutable Platform Governance audit trail.
            </p>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. STICKY SHOWCASE SECTION (LENIS + GSAP)
          ───────────────────────────────────────────────────────────── */}
      <section id="showcase" className="relative w-full bg-[#0a0a0d] border-t border-white/[0.08] py-16">
        <div className="text-center max-w-xl mx-auto mb-6 px-6">
          <p className="text-xs font-mono uppercase tracking-[0.25em] text-purple-400 mb-2">Curated Storefronts</p>
          <h2 className="font-display text-3xl sm:text-4xl text-white">Experience digital tactile design.</h2>
          <p className="mt-2 text-sm text-zinc-400">Scroll through live curated visual themes rendered from merchant theme JSON.</p>
        </div>

        <ReactLenis root>
          <div className="h-[120vh]">
            <StickyCard002
              className="mb-8"
              cards={SHOWCASE_CARDS}
            />
          </div>
        </ReactLenis>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. 7 PRE-SEEDED DEMO ACCOUNTS QUICK-LAUNCHER
          ───────────────────────────────────────────────────────────── */}
      <section id="personas" className="relative z-10 border-t border-white/[0.08] py-24 px-6 md:px-10 max-w-[1360px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3.5 py-1 text-xs font-mono text-purple-300 mb-3">
              <UserCheck className="w-3.5 h-3.5 text-purple-400" />
              Pre-seeded Demo Personas
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-white tracking-tight">
              Test all 7 roles with one click.
            </h2>
            <p className="mt-2 text-sm text-zinc-400 max-w-xl">
              All accounts are configured in PostgreSQL with default password <code className="text-purple-300 font-mono bg-white/[0.06] px-1.5 py-0.5 rounded">aroma1234</code>.
            </p>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm font-medium text-purple-400 hover:text-purple-300 transition"
          >
            Go to Universal Login →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {DEMO_PERSONAS.map((p) => (
            <div
              key={p.email}
              className="rounded-2xl border border-white/[0.08] bg-zinc-900/50 p-5 flex flex-col justify-between hover:border-white/20 transition-all hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-medium text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                    {p.badge}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-white">{p.role}</h3>
                <p className="text-xs font-mono text-zinc-400 mt-1 mb-3">{p.email}</p>
                <p className="text-xs text-zinc-400 leading-relaxed mb-4">{p.desc}</p>
              </div>

              <Link
                href={p.href}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium text-zinc-200 hover:bg-purple-600 hover:text-white hover:border-purple-500 transition-all"
              >
                <span>Login as {p.role.split(" ")[0]}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Universal Bottom Footer */}
      <UniversalFooter />
    </main>
  );
}
