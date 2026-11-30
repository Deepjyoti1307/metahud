import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles, Shield, Database, Award } from "lucide-react";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";

/**
 * Auth Split Screen Layout:
 * - Left: Interactive 3D WaveGrid brand panel with architectural credentials & metrics.
 * - Right: Clean obsidian form view hosting the 7 Demo Personas Launcher & Sign-in.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#09090b] text-[#fafafa] lg:grid-cols-2">
      {/* ── Left — Interactive Brand & Architecture Panel ───────── */}
      <aside className="relative hidden overflow-hidden border-r border-white/[0.08] lg:flex flex-col justify-between p-12 xl:p-16">
        {/* Interactive 3D WaveGrid Canvas */}
        <div className="absolute inset-0 z-0 pointer-events-auto">
          <WaveGridBackground
            colorBase="#0a0a0c"
            colorHigh="#581c87"
            gridSize={32}
            cubeHeight={0.6}
            waveAmplitude={0.18}
            waveMaxHeight={0.22}
            autoAnimate
            vignette
            className="absolute inset-0 opacity-80"
          />
          <div className="absolute inset-0 bg-[radial-gradient(100%_80%_at_40%_50%,transparent_0%,rgba(9,9,11,0.6)_55%,#09090b_100%)] pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#09090b] to-transparent pointer-events-none" />
        </div>

        {/* Top: Brand Header & Return to Landing Link */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/40 bg-purple-600/20 text-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.3)] group-hover:scale-105 transition-transform">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-2xl tracking-tight text-white group-hover:text-purple-200 transition-colors">
                Aroma
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 -mt-1">
                Store Engine
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3.5 py-1.5 text-xs font-mono text-zinc-400 hover:text-white hover:border-white/20 backdrop-blur-md transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Landing</span>
          </Link>
        </div>

        {/* Center: Chapter Statement & Value Proposition */}
        <div className="relative z-10 max-w-lg my-auto py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-mono text-purple-300 mb-6">
            <Shield className="h-3.5 w-3.5" />
            <span>Single Sign-On • Granular RBAC</span>
          </div>

          <h2 className="font-display text-4xl xl:text-5xl leading-[1.08] tracking-tight text-white font-medium">
            One account.
            <span className="block italic text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-violet-200 to-indigo-300">
              Every role.
            </span>
          </h2>

          <p className="mt-5 text-sm sm:text-base leading-relaxed text-zinc-400">
            Platform governance, sales attribution, and merchant workspaces share a single unified sign-on — scoped by role, attributed to the partner who made it possible.
          </p>

          {/* Architecture Trust Badges */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/[0.08] bg-black/40 p-3 backdrop-blur-md">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">Scale</span>
              <span className="text-sm font-semibold text-white font-display">4,500+ SKUs</span>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-black/40 p-3 backdrop-blur-md">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">Database</span>
              <span className="text-sm font-semibold text-emerald-400 font-display">1.91ms p50</span>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-black/40 p-3 backdrop-blur-md">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">Security</span>
              <span className="text-sm font-semibold text-purple-300 font-display">100% RBAC</span>
            </div>
          </div>
        </div>

        {/* Bottom Sub-tag */}
        <div className="relative z-10 border-t border-white/[0.08] pt-4 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <span>Metahud Engineering Assessment</span>
          <span>Day 1–5 Complete</span>
        </div>
      </aside>

      {/* ── Right — Form & 7 Demo Personas Container ─────────────── */}
      <div className="flex items-center justify-center p-6 sm:p-10 xl:p-14 overflow-y-auto">
        <div className="w-full max-w-lg">
          {/* Mobile Header */}
          <div className="mb-8 flex items-center justify-between lg:hidden border-b border-white/[0.08] pb-4">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <span className="font-display text-xl tracking-tight text-white">
                Aroma
              </span>
            </Link>
            <Link href="/" className="text-xs font-mono text-zinc-400 hover:text-white">
              ← Return
            </Link>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
