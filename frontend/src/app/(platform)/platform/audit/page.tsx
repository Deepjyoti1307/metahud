"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Badge, EmptyState } from "@/components/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { AuditLogDTO } from "@aroma/shared";

function renderStateValue(val: unknown) {
  if (!val) return <span className="text-muted-foreground">—</span>;
  if (typeof val === "object" && val !== null) {
    const obj = val as Record<string, any>;
    if ("status" in obj) {
      const isAct = obj.status === "ACTIVE";
      return (
        <Badge
          className={
            isAct
              ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
              : "border-red-500/30 text-red-400 bg-red-500/10"
          }
        >
          {obj.status}
        </Badge>
      );
    }
    if ("creditedRepId" in obj) {
      return (
        <span className="font-mono text-xs text-secondary">
          Rep: {obj.creditedRepId ? obj.creditedRepId.slice(0, 8) + "..." : "Direct"}
        </span>
      );
    }
    return <span className="font-mono text-xs text-muted-foreground">{JSON.stringify(obj)}</span>;
  }
  return <span className="font-mono text-xs">{String(val)}</span>;
}

export default function AuditPage() {
  const { user, loading: authLoading } = useAuth();
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !user) return;
    async function load() {
      try {
        const res = await api<AuditLogDTO[]>("/api/platform/audit");
        setLogs(res);
      } catch (e) {
        console.error("Failed to load audit logs", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [authLoading, user]);

  return (
    <RequireAuth>
      <Shell title="Governance Audit Trail">
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Immutable log of high-privilege platform actions: attribution corrections, status transitions, and administrative overrides.
          </p>

          {loading ? (
            <Card className="p-8 text-center text-muted-foreground">Loading audit logs...</Card>
          ) : logs.length === 0 ? (
            <EmptyState title="No audit entries found" description="Platform administrative actions will appear here." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-panel">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Merchant</th>
                    <th className="px-4 py-3">Before State</th>
                    <th className="px-4 py-3">After State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-panel-2/50 transition">
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          className={
                            log.action === "ATTRIBUTION_CORRECTION"
                              ? "border-purple-500/30 text-purple-400 bg-purple-500/10"
                              : "border-blue-500/30 text-blue-400 bg-blue-500/10"
                          }
                        >
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground">
                        {log.actorEmail ?? (log.actorId ? log.actorId.slice(0, 8) + "..." : "—")}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground">
                        {log.merchantName ?? (log.merchantId ? log.merchantId.slice(0, 8) + "..." : "Global")}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {renderStateValue(log.before)}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {renderStateValue(log.after)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Shell>
    </RequireAuth>
  );
}
