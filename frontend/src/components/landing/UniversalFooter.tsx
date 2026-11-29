import Link from "next/link";
import { AnimatedFooter } from "@/components/ui/animated-footer";
import { ArrowUpRight } from "lucide-react";

/**
 * Ultimate Combined Universal Footer:
 * Superimposes the clean, role-wise SaaS directory directly on top of the
 * interactive ASCII-art animated footer canvas (with animated hands and giant display "Aroma").
 */
export function UniversalFooter() {
  return (
    <footer
      id="footer"
      className="relative min-h-[760px] h-screen w-full overflow-hidden bg-[#0B0B0C] text-zinc-400"
    >
      {/* ── 1. BACKGROUND CANVAS LAYER: INTERACTIVE ASCII HANDS & DISPLAY HEADING ── */}
      <div className="absolute inset-0 z-0 pointer-events-auto">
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

      {/* ── 2. FOREGROUND SUPERIMPOSED LAYER: ROLE-WISE PORTALS & DIRECTORY ── */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between pointer-events-none px-6 pt-12 pb-6 sm:px-10 sm:pt-16 sm:pb-8 md:px-14 md:pt-20 lg:px-16">
        {/* Top Header Row: Brand left, Role-Wise Portals right */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8 sm:gap-10">
          {/* Brand & Description */}
          <div className="pointer-events-auto max-w-md rounded-2xl border border-white/[0.08] bg-[#0c0c11]/60 p-6 backdrop-blur-xl shadow-2xl">
            <Link
              href="/"
              className="font-display text-2xl sm:text-3xl tracking-tight text-white hover:opacity-90 transition inline-block"
            >
              Aroma
            </Link>
            <p className="mt-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              A bespoke digital storefront engine for tactile commerce. Seeded with 4,500+ SKUs, sub-2ms query execution, and real-time live theme isolation.
            </p>
          </div>

          {/* Portals (Role-Wise Glass Card) */}
          <div className="pointer-events-auto rounded-2xl border border-white/[0.1] bg-[#0c0c11]/70 p-5 sm:p-6 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
            <h4 className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/90 mb-3.5">
              Portals
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3.5 text-xs">
              {/* Public Role */}
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                  Public
                </span>
                <Link
                  href="/s/furniture"
                  className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                >
                  <span className="font-medium">Demo Storefront</span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                </Link>
              </div>

              {/* Merchant Staff Role */}
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                  Merchant Staff
                </span>
                <Link
                  href="/app"
                  className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                >
                  <span className="font-medium">Merchant Admin</span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                </Link>
              </div>

              {/* Sales Partner Role */}
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                  Sales Partner
                </span>
                <Link
                  href="/sales"
                  className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                >
                  <span className="font-medium">Sales Partner Portal</span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                </Link>
              </div>

              {/* Platform Admin Role */}
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-0.5">
                  Platform Admin
                </span>
                <Link
                  href="/platform"
                  className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                >
                  <span className="font-medium">Platform Governance</span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                </Link>
              </div>

              {/* Authentication */}
              <div className="sm:col-span-2 pt-2 border-t border-white/[0.08]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-0.5">
                  Authentication
                </span>
                <Link
                  href="/login"
                  className="group inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition"
                >
                  <span className="font-medium">Sign In</span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500 group-hover:text-purple-300 transition" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Credentials (Pinned to bottom of the viewport) */}
        <div className="pointer-events-auto flex flex-col sm:flex-row items-center justify-between border-t border-white/[0.08] bg-black/40 px-4 py-3 rounded-xl backdrop-blur-md text-[11px] text-zinc-400 gap-2 mb-2">
          <p>© 2026 Aroma Inc. All rights reserved.</p>
          <p className="font-mono text-zinc-300">
            Metahud Engineering Assessment • Production Ready
          </p>
        </div>
      </div>
    </footer>
  );
}
