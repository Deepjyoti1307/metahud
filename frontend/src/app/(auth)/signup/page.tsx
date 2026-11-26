"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, homeForRole } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { Button, Input, Label } from "@/components/ui";

function SignupForm() {
  const { signup } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Referral token captured from /signup?ref=<token> — the backend validates it.
  const ref = searchParams.get("ref") ?? undefined;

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
    <div>
      <div className="mb-9">
        <p className="mb-4 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.35em] text-muted-foreground">
          <span className="inline-block h-px w-8 bg-accent-violet-bright/60" aria-hidden="true" />
          Create a store
        </p>
        <h1 className="font-display text-4xl leading-tight tracking-tight text-foreground">Open your store.</h1>
        <p className="mt-3 text-sm text-secondary">
          Create a merchant account — your catalogue, theme, and team come with it.
        </p>
      </div>
      {ref && (
        <p className="mb-7 rounded-xl border border-border bg-panel px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          Referring link detected — your store will be attributed to the referring sales rep.
        </p>
      )}
      <form onSubmit={submit} className="space-y-6">
        <div className="space-y-1.5">
          <Label htmlFor="merchantName">Store name</Label>
          <Input
            id="merchantName"
            value={merchantName}
            onChange={(e) => setMerchantName(e.target.value)}
            placeholder="Demo Furniture"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={busy} className="h-12 w-full text-sm">
          {busy ? "Creating store…" : "Create store"}
        </Button>
      </form>

      <div className="mt-8 border-t hairline pt-5">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading signup...</div>}>
      <SignupForm />
    </React.Suspense>
  );
}
