"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, homeForRole } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui";
import { Zap, Eye, EyeOff, Shield, TrendingUp, Store, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const DEMO_PERSONAS = [
  {
    category: "Platform Governance",
    badgeColor: "border-purple-500/30 text-purple-300 bg-purple-500/10",
    accounts: [
      {
        role: "Main Admin",
        title: "Platform Administrator",
        email: "admin@aroma.com",
        desc: "Full governance, tenant lifecycle & audit log",
      },
    ],
  },
  {
    category: "Sales Hub",
    badgeColor: "border-emerald-500/30 text-emerald-300 bg-emerald-500/10",
    accounts: [
      {
        role: "Sales Admin",
        title: "Sales Director",
        email: "sales@aroma.com",
        desc: "Team performance & lead distribution",
      },
      {
        role: "Sales Rep",
        title: "Rep Alice",
        email: "repa@aroma.com",
        desc: "Permanent token REP-ALICE & referrals",
      },
      {
        role: "Sales Rep",
        title: "Rep Bob",
        email: "repb@aroma.com",
        desc: "Attribution pipeline & merchant leads",
      },
    ],
  },
  {
    category: "Merchant Studio",
    badgeColor: "border-blue-500/30 text-blue-300 bg-blue-500/10",
    accounts: [
      {
        role: "Merchant Owner",
        title: "Demo Furniture (Pro)",
        email: "merchant.a@aroma.com",
        desc: "4,500+ SKUs, theme studio & bulk import",
      },
      {
        role: "Merchant Owner",
        title: "Starter Merchant",
        email: "merchant.b@aroma.com",
        desc: "Standard 1,000 product catalogue plan",
      },
      {
        role: "Merchant Staff",
        title: "Staff Member",
        email: "staff@aroma.com",
        desc: "Catalogue & media editor (no billing)",
      },
    ],
  },
];

function LoginForm() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState(searchParams?.get("email") || "");
  const [password, setPassword] = React.useState(searchParams?.get("email") ? "aroma1234" : "");
  const [showPw, setShowPw] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [activePersonaEmail, setActivePersonaEmail] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const qEmail = searchParams?.get("email");
    if (qEmail) {
      setEmail(qEmail);
      setPassword("aroma1234");
    }
  }, [searchParams]);

  // Already authenticated → redirect to role home
  React.useEffect(() => {
    if (user && !loading) router.replace(homeForRole(user.role));
  }, [user, loading, router]);

  async function quickLogin(targetEmail: string) {
    setEmail(targetEmail);
    setPassword("aroma1234");
    setActivePersonaEmail(targetEmail);
    setBusy(true);
    setError(null);
    try {
      const u = await login(targetEmail, "aroma1234");
      router.replace(homeForRole(u.role));
    } catch (err) {
      setError(apiErrorMessage(err));
      setBusy(false);
      setActivePersonaEmail(null);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(email, password);
      router.replace(homeForRole(u.role));
    } catch (err) {
      setError(apiErrorMessage(err));
      setBusy(false);
      setActivePersonaEmail(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* ── 1. HEADER ────────────────────────────────────────────── */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-mono text-purple-300 mb-3">
          <Zap className="h-3.5 w-3.5" />
          <span>Access Authentication</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Welcome back.
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-zinc-400">
          Enter credentials or choose from the 7 pre-seeded evaluation personas below.
        </p>
      </div>

      {/* ── 2. 7 DEMO PERSONAS 1-CLICK LAUNCHER ──────────────────── */}
      <div className="rounded-3xl border border-white/[0.1] bg-[#0c0c11]/80 p-5 sm:p-6 backdrop-blur-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-purple-300 flex items-center gap-1.5 font-semibold">
            <Zap className="h-3.5 w-3.5 text-purple-400" />
            7 Demo Personas (1-Click Auto-Auth)
          </span>
          <span className="text-[10px] font-mono text-zinc-500">pw: aroma1234</span>
        </div>

        <div className="space-y-4">
          {DEMO_PERSONAS.map((group) => (
            <div key={group.category} className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                {group.category}
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.accounts.map((acc) => {
                  const isSigningIn = busy && activePersonaEmail === acc.email;

                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={busy}
                      onClick={() => quickLogin(acc.email)}
                      className={cn(
                        "group relative flex flex-col text-left rounded-xl border border-white/[0.08] bg-zinc-900/50 p-3 hover:border-purple-500/50 hover:bg-white/[0.05] transition-all duration-200 disabled:opacity-50",
                        isSigningIn && "border-purple-500 bg-purple-950/30",
                      )}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-xs font-semibold text-white group-hover:text-purple-200 transition-colors">
                          {acc.title}
                        </span>
                        {isSigningIn ? (
                          <Loader2 className="h-3.5 w-3.5 text-purple-400 animate-spin" />
                        ) : (
                          <ArrowRight className="h-3 w-3 text-zinc-600 group-hover:text-purple-300 group-hover:translate-x-0.5 transition-all" />
                        )}
                      </div>

                      <span className="text-[10px] font-mono text-zinc-400 truncate">
                        {acc.email}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 3. STANDARD LOGIN FORM ─────────────────────────────────── */}
      <form onSubmit={submit} className="rounded-3xl border border-white/[0.08] bg-zinc-900/30 p-6 backdrop-blur-xl space-y-4">
        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500 block mb-2">
          Or Sign In With Custom Email
        </span>

        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400"
          >
            Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@aroma.com"
            className="w-full rounded-xl border border-white/[0.08] bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400"
            >
              Password
            </label>
            <span className="text-[10px] font-mono text-purple-400">Default: aroma1234</span>
          </div>

          <div className="relative">
            <input
              id="password"
              type={showPw ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/[0.08] bg-black/50 pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs tracking-wide uppercase transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] mt-2"
        >
          {busy ? "Authenticating…" : "Sign In to Workspace"}
        </Button>
      </form>

      {/* ── 4. SIGN UP LINK ────────────────────────────────────────── */}
      <div className="text-center text-xs text-zinc-500">
        Need to register a new tenant?{" "}
        <Link
          href="/signup"
          className="font-medium text-purple-300 hover:text-purple-200 underline underline-offset-4"
        >
          Create a store (with sales referral)
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Loading auth workspace...
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
