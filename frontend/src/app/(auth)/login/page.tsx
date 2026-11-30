"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, homeForRole } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui";
import { Zap, Check } from "lucide-react";

function LoginForm() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = React.useState(searchParams?.get("email") || "");
  const [password, setPassword] = React.useState(searchParams?.get("email") ? "aroma1234" : "");
  const [showPw, setShowPw] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const qEmail = searchParams?.get("email");
    if (qEmail) {
      setEmail(qEmail);
      setPassword("aroma1234");
    }
  }, [searchParams]);

  // Already authenticated → go to the role's home.
  React.useEffect(() => {
    if (user && !loading) router.replace(homeForRole(user.role));
  }, [user, loading, router]);

  async function quickLogin(targetEmail: string) {
    setEmail(targetEmail);
    setPassword("aroma1234");
    setBusy(true);
    setError(null);
    try {
      const u = await login(targetEmail, "aroma1234");
      router.replace(homeForRole(u.role));
    } catch (err) {
      setError(apiErrorMessage(err));
      setBusy(false);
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
    }
  }

  return (
    <div>
      <p className="mb-4 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.35em] text-muted-foreground">
        <span className="inline-block h-px w-8 bg-accent-violet-bright/60" aria-hidden="true" />
        Sign in
      </p>
      <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground">
        Welcome back.
      </h1>
      <p className="mt-3 text-sm text-secondary">
        Enter your credentials to reach your Aroma workspace.
      </p>

      <form onSubmit={submit} className="mt-9 space-y-7">
        <div className="space-y-2">
          <label
            htmlFor="email"
            className="block text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@aroma.com"
            className="w-full border-b border-border bg-transparent pb-2.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground"
            >
              Password
            </label>
            <a
              href="#"
              className="text-xs font-medium text-accent-violet-bright hover:underline"
            >
              Forgot?
            </a>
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
              className="w-full border-b border-border bg-transparent pb-2.5 pr-14 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-0 top-1/2 -translate-y-1/2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={busy} className="h-12 w-full text-sm">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      {/* Demo 1-Click Quick Access */}
      <div className="mt-9 rounded-2xl border border-white/[0.08] bg-zinc-900/60 p-5 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-purple-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            1-Click Demo Login
          </p>
          <span className="text-[10px] font-mono text-zinc-500">Auto-auth</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Platform Admin", email: "admin@aroma.com" },
            { label: "Sales Admin", email: "sales@aroma.com" },
            { label: "Rep A", email: "repa@aroma.com" },
            { label: "Rep B", email: "repb@aroma.com" },
            { label: "Merchant A (Pro)", email: "merchant.a@aroma.com" },
            { label: "Merchant B (Starter)", email: "merchant.b@aroma.com" },
            { label: "Staff", email: "staff@aroma.com" },
          ].map((d) => (
            <button
              key={d.email}
              type="button"
              disabled={busy}
              onClick={() => quickLogin(d.email)}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-all hover:bg-purple-600 hover:text-white hover:border-purple-500 disabled:opacity-50"
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-zinc-500">
          Default password for all accounts: <code className="text-purple-300 font-mono">aroma1234</code>
        </p>
      </div>

      <p className="mt-8 text-sm text-muted-foreground">
        New to Aroma?{" "}
        <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:underline">
          Create a store
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-zinc-400">Loading workspace...</div>}>
      <LoginForm />
    </React.Suspense>
  );
}
