"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge } from "@/components/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { SalesDashboardDTO, RepReferralsDTO } from "@aroma/shared";

export default function SalesDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<SalesDashboardDTO | null>(null);
  const [repReferrals, setRepReferrals] = useState<RepReferralsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const isSalesAdmin = user?.role === "SALES_ADMIN";

  useEffect(() => {
    async function load() {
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
        setLoading(false);
      }
    }
    load();
  }, [isSalesAdmin]);

  return (
    <RequireAuth>
      <Shell title={isSalesAdmin ? "Sales Team Overview" : "Sales Representative Dashboard"}>
        <div className="space-y-6">
          {/* Header metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                {isSalesAdmin ? "Total Merchants" : "Credited Merchants"}
              </p>
              <p className="text-3xl font-bold text-foreground mt-2 font-display">
                {loading
                  ? "—"
                  : isSalesAdmin
                  ? dashboard?.totalMerchants ?? 0
                  : repReferrals?.credited.length ?? 0}
              </p>
            </Card>

            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Paid Conversions
              </p>
              <p className="text-3xl font-bold text-emerald-400 mt-2 font-display">
                {loading
                  ? "—"
                  : isSalesAdmin
                  ? dashboard?.totalPaid ?? 0
                  : repReferrals?.credited.filter((m) => m.conversion === "PAID").length ?? 0}
              </p>
            </Card>

            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                {isSalesAdmin ? "Active Sales Reps" : "Referral Token"}
              </p>
              <p className="text-xl font-bold text-foreground mt-2 font-mono truncate">
                {loading
                  ? "—"
                  : isSalesAdmin
                  ? dashboard?.team.length ?? 0
                  : repReferrals?.referralToken ?? "N/A"}
              </p>
            </Card>
          </div>

          {/* Quick Navigation Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {isSalesAdmin && (
              <Card className="p-6 bg-panel border-border flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-display text-foreground">Team Management</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Monitor sales rep performance, active follow-ups, and credited conversion metrics.
                  </p>
                </div>
                <div className="mt-4">
                  <Link href="/sales/team">
                    <Button variant="secondary" className="w-full sm:w-auto">
                      View Team →
                    </Button>
                  </Link>
                </div>
              </Card>
            )}

            <Card className="p-6 bg-panel border-border flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display text-foreground">Leads & Follow-up Queue</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage merchant leads and active follow-up assignments across the sales pipeline.
                </p>
              </div>
              <div className="mt-4">
                <Link href="/sales/leads">
                  <Button variant="secondary" className="w-full sm:w-auto">
                    Open Leads →
                  </Button>
                </Link>
              </div>
            </Card>

            <Card className="p-6 bg-panel border-border flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display text-foreground">Referral Links & Signups</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  View and copy your personal merchant referral token and track acquired storefronts.
                </p>
              </div>
              <div className="mt-4">
                <Link href="/sales/referrals">
                  <Button variant="secondary" className="w-full sm:w-auto">
                    Open Referrals →
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
