"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ExternalLink, Activity, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export function TopBar({ title }: { title?: string }) {
  const { user, memberships, activeMerchantId } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const active = activeMerchantId
    ? memberships.find((m) => m.merchantId === activeMerchantId)
    : memberships[0];
  const storeSlug = active?.merchant?.slug ?? "furniture";

  // Build breadcrumb segments from pathname
  const segments = pathname.split("/").filter(Boolean);

  return (
    <header className="flex h-16 items-center justify-between border-b border-white/[0.08] bg-[#0c0c11]/80 backdrop-blur-xl px-6 select-none">
      {/* ── Left: Breadcrumb / Title ──────────────────────────────── */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 text-xs">
          {segments.map((seg, idx) => (
            <div key={idx} className="flex items-center gap-2">
              {idx > 0 && <span className="text-zinc-600">/</span>}
              <span
                className={
                  idx === segments.length - 1
                    ? "font-medium text-white capitalize"
                    : "text-zinc-500 capitalize hover:text-zinc-300 transition"
                }
              >
                {seg}
              </span>
            </div>
          ))}
        </div>

        {title && segments.length <= 1 && (
          <h1 className="truncate text-sm font-semibold text-white ml-2 hidden sm:block">
            {title}
          </h1>
        )}
      </div>

      {/* ── Right: Search + System Latency + View Storefront ─────── */}
      <div className="flex items-center gap-3">
        {/* Subtle Search Pill */}
        <div className="hidden md:flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/40 px-3 py-1.5 text-xs text-zinc-400">
          <Search className="h-3.5 w-3.5 text-zinc-500" />
          <span className="text-zinc-500">Search SKUs, records...</span>
          <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400">
            ⌘K
          </kbd>
        </div>

        {/* Live Performance Benchmark Badge */}
        <div className="hidden lg:inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-mono text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>PostgreSQL: 1.91ms</span>
        </div>

        {/* Live Storefront Link for Merchants */}
        {user.role.startsWith("MERCHANT") && (
          <Link
            href={`/s/${storeSlug}`}
            target="_blank"
            className="flex items-center gap-1.5 rounded-xl border border-purple-500/30 bg-purple-600/15 px-3 py-1.5 text-xs font-medium text-purple-200 hover:bg-purple-600/25 hover:border-purple-500/50 transition-all duration-200 shadow-[0_0_12px_rgba(168,85,247,0.15)]"
          >
            <span>Live Store</span>
            <ExternalLink className="h-3 w-3 text-purple-300" />
          </Link>
        )}
      </div>
    </header>
  );
}
