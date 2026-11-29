import Link from "next/link";
import { AnimatedFooter } from "@/components/ui/animated-footer";
import { ArrowUpRight } from "lucide-react";

/**
 * Universal Dual-Layered Footer:
 * 1. Clean classic directory: Aroma description, role-wise portals, and copyright/assessment notes.
 * 2. Overlapped with the signature interactive ASCII-art animated footer underneath.
 */
export function UniversalFooter() {
  return (
    <footer id="footer" className="relative w-full bg-[#09090b] text-zinc-400">
      {/* ── 1. CLEAN CLASSIC DIRECTORY (NO SLOP) ────────────────── */}
      <div className="relative z-10 border-t border-white/[0.08] bg-gradient-to-b from-[#09090b] via-[#0d0d12]/95 to-[#0b0b0c]/90 px-6 pt-16 pb-12 sm:px-8 md:px-12 backdrop-blur-2xl">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-10">
            {/* Left: Aroma Brand & Description */}
            <div className="max-w-md">
              <Link
                href="/"
                className="font-display text-2xl tracking-tight text-white hover:opacity-90 transition inline-block"
              >
                Aroma
              </Link>
              <p className="mt-3 text-xs sm:text-sm text-zinc-400 leading-relaxed">
                A bespoke digital storefront engine for tactile commerce. Seeded with 4,500+ SKUs, sub-2ms query execution, and real-time live theme isolation.
              </p>
            </div>

            {/* Right: Portals (Role-Wise) */}
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-white mb-4">
                Portals
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-4 text-xs">
                {/* Public / Customer */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                    Public
                  </span>
                  <Link
                    href="/s/furniture"
                    className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                  >
                    <span>Demo Storefront</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                  </Link>
                </div>

                {/* Merchant Staff */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                    Merchant Staff
                  </span>
                  <Link
                    href="/app"
                    className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                  >
                    <span>Merchant Admin</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                  </Link>
                </div>

                {/* Sales Partner */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                    Sales Partner
                  </span>
                  <Link
                    href="/sales"
                    className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                  >
                    <span>Sales Partner Portal</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                  </Link>
                </div>

                {/* Platform Admin */}
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                    Platform Admin
                  </span>
                  <Link
                    href="/platform"
                    className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                  >
                    <span>Platform Governance</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                  </Link>
                </div>

                {/* Authentication */}
                <div className="sm:col-span-2 pt-2 border-t border-white/[0.04]">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block mb-0.5">
                    Authentication
                  </span>
                  <Link
                    href="/login"
                    className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                  >
                    <span>Sign In</span>
                    <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                  </Link>
                </div>
              </div>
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
      <div className="relative -mt-4 h-[55vh] min-h-[420px] w-full overflow-hidden border-t border-white/[0.04]">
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
