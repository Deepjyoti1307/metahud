"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Store,
  CreditCard,
  FileText,
  Shield,
  ArrowRight,
  Sparkles,
  Users,
  CheckCircle2,
} from "lucide-react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { api } from "@/lib/api-client";
import type { PlatformMerchantDTO, AuditLogDTO } from "@aroma/shared";

export default function PlatformDashboardPage() {
  const [merchants, setMerchants] = useState<PlatformMerchantDTO[]>([]);
  const [auditCount, setAuditCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [mRes, aRes] = await Promise.all([
          api<PlatformMerchantDTO[]>("/api/platform/merchants"),
          api<AuditLogDTO[]>("/api/platform/audit"),
        ]);
        setMerchants(mRes);
        setAuditCount(aRes.length);
      } catch (e) {
        console.error("Failed to load platform data", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <RequireAuth>
      <Shell title="Platform Administration">
        <div className="space-y-8">
          {/* ── 1. WELCOME BANNER ───────────────────────────────────── */}
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-r from-purple-950/30 via-zinc-900/60 to-zinc-950/80 p-6 sm:p-8 md:p-10 backdrop-blur-2xl shadow-2xl">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-purple-600/15 blur-[100px] pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-mono text-purple-300 mb-3">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Platform Governance Engine</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-white">
                  Main Administration
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                  Cross-tenant orchestration, merchant lifecycle control, executive attribution reassignment, and immutable audit trails.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-mono text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>100% RBAC Isolation Active</span>
              </div>
            </div>
          </div>

          {/* ── 2. METRIC CARDS ─────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Active Merchants</span>
                <Store className="h-4 w-4 text-purple-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                {loading ? "—" : merchants.filter((m) => m.status === "ACTIVE").length}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                {loading ? "Loading..." : `${merchants.length} total registered tenants`}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Paid Subscriptions</span>
                <CreditCard className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-bold text-emerald-400">
                {loading ? "—" : merchants.filter((m) => m.conversion === "PAID").length}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                Active recurring billing machine
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">Audit Log Entries</span>
                <FileText className="h-4 w-4 text-blue-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                {loading ? "—" : auditCount}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                Immutable cryptographic trail
              </p>
            </div>
          </div>

          {/* ── 3. WORKSPACE MODULES ────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Link
              href="/platform/merchants"
              className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-6 backdrop-blur-xl hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-300 group-hover:scale-105 transition-transform">
                    <Store className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-purple-300 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-base mb-1.5 group-hover:text-purple-200 transition-colors">
                  Merchant Governance
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Manage tenant accounts, suspend/activate stores, inspect product inventories, and perform executive attribution corrections.
                </p>
              </div>

              <div className="mt-6 flex items-center gap-2 text-xs font-mono text-purple-400">
                <span>Open Registry</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </Link>

            <Link
              href="/platform/audit"
              className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-6 backdrop-blur-xl hover:border-blue-500/40 hover:bg-white/[0.04] transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-300 group-hover:scale-105 transition-transform">
                    <FileText className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-blue-300 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="font-semibold text-white text-base mb-1.5 group-hover:text-blue-200 transition-colors">
                  Immutable Audit Trail
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Inspect cryptographic and operational governance audit logs with before/after state diffs, actor IPs, and timestamp hashes.
                </p>
              </div>

              <div className="mt-6 flex items-center gap-2 text-xs font-mono text-blue-400">
                <span>View Full Log</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </Link>
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
