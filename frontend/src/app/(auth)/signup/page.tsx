"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, homeForRole } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui";
import { Sparkles, Link2, CheckCircle2 } from "lucide-react";

function SignupForm() {
  const { signup } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const ref = searchParams?.get("ref") ?? undefined;

  const [merchantName, setMerchantName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await signup({ email, password, merchantName, ref });
      router.replace(homeForRole(u.role));
    } catch (err) {
      setError(apiErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* ── 1. HEADER ────────────────────────────────────────────── */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-mono text-purple-300 mb-3">
          <Sparkles className="h-3.5 w-3.5" />
          <span>New Merchant Onboarding</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Open your store.
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-zinc-400">
          Create an isolated digital catalogue tenant — pre-seeded categories, live theme customizer, and staff RBAC included.
        </p>
      </div>

      {/* ── 2. REFERRAL LINK DETECTION CALLOUT ─────────────────────── */}
      {ref && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs backdrop-blur-md">
          <Link2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <div>
            <span className="font-semibold text-emerald-300 block">
              Partner Referral Detected: <code className="font-mono text-white">{ref}</code>
            </span>
            <span className="text-zinc-400 text-[11px]">
              This new store will be permanently credited to the referring sales representative.
            </span>
          </div>
        </div>
      )}

      {/* ── 3. SIGNUP FORM ────────────────────────────────────────── */}
      <form onSubmit={submit} className="rounded-3xl border border-white/[0.08] bg-zinc-900/40 p-6 backdrop-blur-xl space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="merchantName"
            className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400"
          >
            Store / Brand Name
          </label>
          <input
            id="merchantName"
            value={merchantName}
            onChange={(e) => setMerchantName(e.target.value)}
            placeholder="e.g. Nordic Atelier"
            required
            className="w-full rounded-xl border border-white/[0.08] bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400"
          >
            Owner Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@atelier.com"
            required
            className="w-full rounded-xl border border-white/[0.08] bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="password"
            className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400"
          >
            Master Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
            className="w-full rounded-xl border border-white/[0.08] bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
          />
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
          {busy ? "Provisioning Tenant…" : "Create Merchant Store"}
        </Button>
      </form>

      {/* ── 4. SIGN IN LINK ────────────────────────────────────────── */}
      <div className="text-center text-xs text-zinc-500">
        Already registered?{" "}
        <Link
          href="/login"
          className="font-medium text-purple-300 hover:text-purple-200 underline underline-offset-4"
        >
          Sign in with existing credentials
        </Link>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-center font-mono text-xs text-zinc-500">
          Loading registration...
        </div>
      }
    >
      <SignupForm />
    </React.Suspense>
  );
}
