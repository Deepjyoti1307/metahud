"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Badge, EmptyState } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api-client";
import type { SalesDashboardDTO } from "@aroma/shared";

export default function TeamPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<SalesDashboardDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !user) return;
    async function load() {
      try {
        const res = await api<SalesDashboardDTO>("/api/sales/dashboard");
        setData(res);
      } catch (e) {
        console.error("Failed to load team data", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [authLoading, user]);

  return (
    <RequireAuth>
      <Shell title="Sales Team Performance">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Total Team Acquired Merchants
              </p>
              <p className="text-3xl font-bold text-foreground mt-2 font-display">
                {loading ? "—" : data?.totalMerchants ?? 0}
              </p>
            </Card>

            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Total Paid Conversions
              </p>
              <p className="text-3xl font-bold text-emerald-400 mt-2 font-display">
                {loading ? "—" : data?.totalPaid ?? 0}
              </p>
            </Card>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-display text-foreground">Sales Representatives Breakdown</h3>

            {loading ? (
              <Card className="p-8 text-center text-muted-foreground">Loading team performance...</Card>
            ) : !data?.team || data.team.length === 0 ? (
              <EmptyState title="No sales reps found" />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border bg-panel">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                    <tr>
                      <th className="px-4 py-3">Sales Rep</th>
                      <th className="px-4 py-3">Sales ID</th>
                      <th className="px-4 py-3">Referral Token</th>
                      <th className="px-4 py-3 text-center">Credited Merchants</th>
                      <th className="px-4 py-3 text-center">Paid Conversions</th>
                      <th className="px-4 py-3 text-center">Active Follow-ups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.team.map((rep) => (
                      <tr key={rep.repId} className="hover:bg-panel-2/50 transition">
                        <td className="px-4 py-3 font-medium text-foreground">{rep.email}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{rep.salesId}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{rep.referralToken}</td>
                        <td className="px-4 py-3 text-center font-bold text-foreground">
                          {rep.creditedMerchants}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-bold text-emerald-400">{rep.paidConversions}</span>
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-muted-foreground">
                          {rep.followUpCount}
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
