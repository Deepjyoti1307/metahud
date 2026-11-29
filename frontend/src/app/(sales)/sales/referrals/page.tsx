"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge, EmptyState } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { RepReferralsDTO } from "@aroma/shared";

export default function ReferralsPage() {
  const [data, setData] = useState<RepReferralsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setError(null);
        const res = await api<RepReferralsDTO>("/api/sales/referrals");
        setData(res);
      } catch (e: any) {
        console.error("Failed to load referrals", e);
        setError(e?.message || "Failed to load referrals");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const fullReferralUrl =
    typeof window !== "undefined" && data
      ? `${window.location.origin}${data.referralLink}`
      : data?.referralLink ?? "";

  function copyLink() {
    if (!fullReferralUrl) return;
    navigator.clipboard.writeText(fullReferralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <RequireAuth>
      <Shell title="My Referrals & Attribution">
        <div className="space-y-6">
          {error && (
            <Card className="p-4 bg-amber-500/10 border-amber-500/20 text-amber-300 text-sm">
              <p className="font-semibold">Unable to load referral profile</p>
              <p className="text-xs text-amber-400/80 mt-1">{error}</p>
            </Card>
          )}

          {/* Referral link card */}
          <Card className="p-6 bg-panel border-border space-y-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Personal Referral Link</h3>
              <p className="text-sm text-muted-foreground">
                Merchants who sign up with your unique token are permanently credited to your sales account.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <input
                readOnly
                value={loading ? "Loading..." : fullReferralUrl}
                className="flex-1 h-10 px-3 rounded-md bg-input border border-input text-foreground font-mono text-sm outline-none"
              />
              <Button onClick={copyLink} variant="primary" disabled={loading}>
                {copied ? "Copied!" : "Copy Link"}
              </Button>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
              <span>Sales ID: <strong className="text-foreground">{data?.salesId ?? "—"}</strong></span>
              <span>Token: <strong className="text-foreground">{data?.referralToken ?? "—"}</strong></span>
            </div>
          </Card>

          {/* Credited merchants list */}
          <div className="space-y-3">
            <h3 className="text-lg font-display text-foreground">
              Credited Merchants ({data?.credited.length ?? 0})
            </h3>

            {loading ? (
              <Card className="p-8 text-center text-muted-foreground">Loading credited merchants...</Card>
            ) : !data?.credited || data.credited.length === 0 ? (
              <EmptyState
                title="No referred merchants yet"
                description="Share your referral link with new merchants to earn permanent attribution credit."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border bg-panel">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                    <tr>
                      <th className="px-4 py-3">Merchant Name</th>
                      <th className="px-4 py-3">Store Slug</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Conversion</th>
                      <th className="px-4 py-3">Acquired At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.credited.map((m) => (
                      <tr key={m.id} className="hover:bg-panel-2/50 transition">
                        <td className="px-4 py-3 font-medium text-foreground">{m.name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{m.slug}</td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              m.status === "ACTIVE"
                                ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                                : "border-amber-500/30 text-amber-400 bg-amber-500/10"
                            }
                          >
                            {m.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              m.conversion === "PAID"
                                ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                                : "border-zinc-500/30 text-zinc-400 bg-zinc-500/10"
                            }
                          >
                            {m.conversion}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
