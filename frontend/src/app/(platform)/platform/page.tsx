"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge } from "@/components/ui";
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
        <div className="space-y-6">
          {/* Header metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Active Merchants
              </p>
              <p className="text-3xl font-bold text-foreground mt-2 font-display">
                {loading ? "—" : merchants.filter((m) => m.status === "ACTIVE").length}
              </p>
            </Card>

            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Paid Subscriptions
              </p>
              <p className="text-3xl font-bold text-emerald-400 mt-2 font-display">
                {loading ? "—" : merchants.filter((m) => m.conversion === "PAID").length}
              </p>
            </Card>

            <Card className="bg-panel border-border">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Audit Log Entries
              </p>
              <p className="text-3xl font-bold text-foreground mt-2 font-display">
                {loading ? "—" : auditCount}
              </p>
            </Card>
          </div>

          {/* Quick navigation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-6 bg-panel border-border flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display text-foreground">Merchant Governance</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage merchant accounts, suspend/activate stores, and perform executive attribution corrections.
                </p>
              </div>
              <div className="mt-4">
                <Link href="/platform/merchants">
                  <Button variant="secondary" className="w-full sm:w-auto">
                    Manage Merchants →
                  </Button>
                </Link>
              </div>
            </Card>

            <Card className="p-6 bg-panel border-border flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display text-foreground">Immutable Audit Trail</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Inspect cryptographic and operational governance audit logs with before/after state diffs.
                </p>
              </div>
              <div className="mt-4">
                <Link href="/platform/audit">
                  <Button variant="secondary" className="w-full sm:w-auto">
                    View Audit Logs →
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
