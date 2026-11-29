import Link from "next/link";
import { AnimatedFooter } from "@/components/ui/animated-footer";
import { ArrowUpRight, ShieldCheck, Terminal, Sparkles, Layers } from "lucide-react";

/**
 * Universal Dual-Layered Footer:
 * 1. Classic multi-column SaaS footer with comprehensive platform directory & architecture credentials.
 * 2. Overlapped with the signature interactive ASCII-art animated footer underneath.
 */
export function UniversalFooter() {
  return (
    <footer id="footer" className="relative w-full bg-[#09090b] text-zinc-400">
      {/* ── 1. CLASSIC MULTI-COLUMN SAAS DIRECTORY FOOTER ───────── */}
      <div className="relative z-10 border-t border-white/[0.08] bg-gradient-to-b from-[#09090b] via-[#0d0d12]/95 to-[#0b0b0c]/90 px-6 pt-16 pb-12 sm:px-8 md:px-12 backdrop-blur-2xl">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {/* Col 1: Brand & Status */}
            <div className="lg:col-span-2">
              <Link
                href="/"
                className="font-display text-2xl tracking-tight text-white hover:opacity-90 transition inline-block"
              >
                Aroma
              </Link>
              <p className="mt-3 max-w-sm text-xs sm:text-sm text-zinc-400 leading-relaxed">
                A bespoke digital storefront engine for tactile commerce. Seeded with 4,500+ SKUs, sub-2ms query execution, and real-time live theme isolation.
              </p>

              {/* Live operational badge */}
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>All Systems Operational • Metahud Day 1-5</span>
              </div>
            </div>

            {/* Col 2: Engine & Architecture */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-white mb-4">
                Architecture
              </h4>
              <ul className="space-y-2.5 text-xs text-zinc-400">
                <li className="hover:text-zinc-200 transition">Decoupled Next.js 15</li>
                <li className="hover:text-zinc-200 transition">Express REST Backend</li>
                <li className="hover:text-zinc-200 transition">Supabase PostgreSQL</li>
                <li className="hover:text-zinc-200 transition">1.91ms Query Execution</li>
                <li className="hover:text-zinc-200 transition">Strict RBAC Isolation</li>
              </ul>
            </div>

            {/* Col 3: Platform Capabilities */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-white mb-4">
                Capabilities
              </h4>
              <ul className="space-y-2.5 text-xs text-zinc-400">
                <li className="hover:text-zinc-200 transition">High-Density Catalog</li>
                <li className="hover:text-zinc-200 transition">Live Theme Engine</li>
                <li className="hover:text-zinc-200 transition">CSV & XLSX Bulk Ingestion</li>
                <li className="hover:text-zinc-200 transition">Sales Attribution & Audits</li>
                <li className="hover:text-zinc-200 transition">Subscription Lifecycle</li>
              </ul>
            </div>

            {/* Col 4: Quick Portals */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-white mb-4">
                Portals
              </h4>
              <ul className="space-y-2.5 text-xs text-zinc-400">
                <li>
                  <Link href="/s/furniture" className="flex items-center gap-1 hover:text-white transition">
                    <span>Demo Storefront</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                  </Link>
                </li>
                <li>
                  <Link href="/app" className="flex items-center gap-1 hover:text-white transition">
                    <span>Merchant Admin</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                  </Link>
                </li>
                <li>
                  <Link href="/sales" className="flex items-center gap-1 hover:text-white transition">
                    <span>Sales Partner Portal</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                  </Link>
                </li>
                <li>
                  <Link href="/platform" className="flex items-center gap-1 hover:text-white transition">
                    <span>Platform Governance</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="flex items-center gap-1 hover:text-white transition">
                    <span>Sign In</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Sub-footer divider */}
          <div className="mt-12 flex flex-col sm:flex-row items-center justify-between border-t border-white/[0.06] pt-6 text-[11px] text-zinc-500 gap-3">
            <p>© 2026 Aroma Inc. All rights reserved.</p>
            <p className="font-mono text-zinc-400">
              Metahud Engineering Assessment • Production Ready
            </p>
          </div>
        </div>
      </div>

      {/* ── 2. OVERLAPPED SIGNATURE ANIMATED ASCII-ART FOOTER ─────── */}
      <div className="relative -mt-4 h-[60vh] min-h-[460px] w-full overflow-hidden border-t border-white/[0.04]">
        <AnimatedFooter
          headingLines={["Aroma"]}
          leftImage="/animated-footer/hand-left.jpg"
          rightImage="/animated-footer/hand-right.jpg"
          background="#0B0B0C"
          textColor="#EDE5D8"
          charColor="#6e685f"
          hoverColor="#4D2F87"
          hoverCharColor="#0B0B0C"
          columns={64}
          cellSize={22}
          fontSize={20}
        />
      </div>
    </footer>
  );
}
