"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Badge, EmptyState } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { AuditLogDTO } from "@aroma/shared";

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await api<AuditLogDTO[]>("/platform/audit");
        setLogs(res);
      } catch (e) {
        console.error("Failed to load audit logs", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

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
                    <th className="px-4 py-3">Actor ID</th>
                    <th className="px-4 py-3">Merchant ID</th>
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
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {log.actorId ? log.actorId.slice(0, 8) + "..." : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {log.merchantId ? log.merchantId.slice(0, 8) + "..." : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground max-w-xs truncate">
                        {log.before ? JSON.stringify(log.before) : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground max-w-xs truncate">
                        {log.after ? JSON.stringify(log.after) : "—"}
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
