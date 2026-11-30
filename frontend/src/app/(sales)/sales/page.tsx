"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Share2,
  Target,
  Users,
  BarChart3,
  ArrowRight,
  TrendingUp,
  Award,
  Link2,
  Copy,
  Check,
} from "lucide-react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { SalesDashboardDTO, RepReferralsDTO } from "@aroma/shared";

export default function SalesDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<SalesDashboardDTO | null>(null);
  const [repReferrals, setRepReferrals] = useState<RepReferralsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const isSalesAdmin = user?.role === "SALES_ADMIN";

  useEffect(() => {
    async function load() {
      // Don't fire the data request until the session is actually hydrated —
      // RequireAuth only gates the render, so on a hard refresh / anonymous
      // visit `user` is null and an unauthenticated call would 401.
      if (!user) return;
      try {
        if (isSalesAdmin) {
          const data = await api<SalesDashboardDTO>("/api/sales/dashboard");
          setDashboard(data);
        } else {
          const data = await api<RepReferralsDTO>("/api/sales/referrals");
          setRepReferrals(data);
        }
      } catch (e) {
        console.error("Failed to load sales data", e);
      } finally {
        if (user) setLoading(false);
      }
    }
    load();
  }, [user, isSalesAdmin]);

  const referralToken = repReferrals?.referralToken ?? "REP-ALICE";
  const referralLink =
    repReferrals?.referralLink ??
    (typeof window !== "undefined"
      ? `${window.location.origin}/signup?ref=${referralToken}`
      : `http://localhost:3000/signup?ref=${referralToken}`);

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <RequireAuth>
      <Shell title={isSalesAdmin ? "Sales Team Overview" : "Sales Representative Hub"}>
        <div className="space-y-8">
          {/* ── 1. WELCOME BANNER ───────────────────────────────────── */}
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-r from-emerald-950/30 via-zinc-900/60 to-zinc-950/80 p-6 sm:p-8 md:p-10 backdrop-blur-2xl shadow-2xl">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-600/15 blur-[100px] pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono text-emerald-300 mb-3">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>{isSalesAdmin ? "Sales Leadership Hub" : "Rep Attribution Hub"}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-white">
                  {isSalesAdmin ? "Team Performance Overview" : "Sales Representative Workspace"}
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                  Permanent referral attribution, lead pipeline tracking, commission governance, and merchant onboarding.
                </p>
              </div>

              {/* Referral Link Copy Pill */}
              <div className="flex flex-col gap-1.5 shrink-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Your Attribution Token
                </span>
                <button
                  onClick={copyLink}
                  className="group flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-600/15 px-3.5 py-2 text-xs font-mono text-emerald-300 hover:bg-emerald-600/25 hover:border-emerald-500/50 transition-all shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                >
                  <Link2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="truncate max-w-[180px]">{referralToken}</span>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-zinc-400 group-hover:text-emerald-300 transition-colors" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* ── 2. METRIC CARDS ─────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">
                  {isSalesAdmin ? "Total Merchants" : "Credited Merchants"}
                </span>
                <Award className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                {loading
                  ? "—"
                  : isSalesAdmin
                  ? dashboard?.totalMerchants ?? 0
                  : repReferrals?.credited.length ?? 0}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                Attributed via permanent token
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">
                  {isSalesAdmin ? "Paid Conversions" : "Paid Merchants"}
                </span>
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-bold text-emerald-400">
                {loading
                  ? "—"
                  : isSalesAdmin
                  ? dashboard?.totalPaid ?? 0
                  : repReferrals?.credited.filter((c) => c.conversion === "PAID").length ?? 0}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                {isSalesAdmin
                  ? "Across all sales representatives"
                  : "Active revenue generating stores"}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between text-zinc-500 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider">
                  {isSalesAdmin ? "Team Roster Size" : "Rep ID Reference"}
                </span>
                <Users className="h-4 w-4 text-blue-400" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-bold text-white">
                {loading
                  ? "—"
                  : isSalesAdmin
                  ? dashboard?.team.length ?? 0
                  : repReferrals?.salesId ?? "REP-01"}
              </p>
              <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                {isSalesAdmin ? "Reps actively tracking" : "Assigned attribution profile"}
              </p>
            </div>
          </div>

          {/* ── 3. WORKSPACE MODULES ────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/sales/referrals"
              className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-emerald-500/40 hover:bg-white/[0.04] transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 group-hover:scale-105 transition-transform">
                  <Share2 className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-emerald-300 group-hover:translate-x-1 transition-all" />
              </div>
              <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-emerald-200 transition-colors">
                Attribution & Referrals
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Generate custom referral links and track verified merchants credited to your profile.
              </p>
            </Link>

            <Link
              href="/sales/leads"
              className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-emerald-500/40 hover:bg-white/[0.04] transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-300 group-hover:scale-105 transition-transform">
                  <Target className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-blue-300 group-hover:translate-x-1 transition-all" />
              </div>
              <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-blue-200 transition-colors">
                Lead Pipeline & Inquiries
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Follow up on merchant inquiries, log contact touches, and convert prospect interest into store creation.
              </p>
            </Link>

            <Link
              href="/sales/team"
              className="group rounded-2xl border border-white/[0.08] bg-zinc-900/40 p-5 backdrop-blur-xl hover:border-emerald-500/40 hover:bg-white/[0.04] transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-300 group-hover:scale-105 transition-transform">
                  <Users className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-purple-300 group-hover:translate-x-1 transition-all" />
              </div>
              <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-purple-200 transition-colors">
                Sales Team Roster
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Review representative conversion rates, leaderboard rankings, and performance quotas.
              </p>
            </Link>
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
