"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge, EmptyState, Dialog, Input, Label, Textarea, Select } from "@/components/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { PlatformMerchantDTO, SalesDashboardDTO } from "@aroma/shared";

export default function PlatformMerchantsPage() {
  const { user, loading: authLoading } = useAuth();
  const [merchants, setMerchants] = useState<PlatformMerchantDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [reps, setReps] = useState<{ userId: string; email: string; salesId: string }[]>([]);

  // Attribution correction modal
  const [correctingMerchant, setCorrectingMerchant] = useState<PlatformMerchantDTO | null>(null);
  const [newRepUserId, setNewRepUserId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [mRes, sRes] = await Promise.all([
        api<PlatformMerchantDTO[]>("/api/platform/merchants"),
        api<SalesDashboardDTO>("/api/sales/dashboard").catch(() => null),
      ]);
      setMerchants(mRes);
      if (sRes) {
        setReps(sRes.team.map((t) => ({ userId: t.userId, email: t.email, salesId: t.salesId })));
      }
    } catch (e) {
      console.error("Failed to load merchants", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authLoading || !user) return;
    loadData();
  }, [authLoading, user]);

  async function toggleStatus(merchant: PlatformMerchantDTO) {
    const nextStatus = merchant.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      await api(`/api/platform/merchants/${merchant.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadData();
    } catch (e) {
      console.error("Failed to update status", e);
      alert("Failed to update merchant status");
    }
  }

  async function handleAttributionCorrection() {
    if (!correctingMerchant || !newRepUserId || !reason.trim()) return;
    setSaving(true);
    try {
      await api(`/api/platform/referrals/${correctingMerchant.id}/correction`, {
        method: "POST",
        body: JSON.stringify({
          newCreditedRepUserId: newRepUserId,
          reason: reason.trim(),
        }),
      });
      setCorrectingMerchant(null);
      setReason("");
      await loadData();
    } catch (e) {
      console.error("Attribution correction failed", e);
      alert("Attribution correction failed. Please check your input.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <RequireAuth>
      <Shell title="Merchant Governance">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Main Admin controls: manage account status, review plan bindings, and perform audited attribution corrections.
            </p>
          </div>

          {loading ? (
            <Card className="p-8 text-center text-muted-foreground">Loading merchants...</Card>
          ) : merchants.length === 0 ? (
            <EmptyState title="No merchants registered" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-panel">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                  <tr>
                    <th className="px-4 py-3">Merchant</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Conversion</th>
                    <th className="px-4 py-3">Credited Rep</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {merchants.map((m) => (
                    <tr key={m.id} className="hover:bg-panel-2/50 transition">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{m.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{m.slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          className={
                            m.status === "ACTIVE"
                              ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                              : "border-red-500/30 text-red-400 bg-red-500/10"
                          }
                        >
                          {m.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{m.plan ?? "None"}</td>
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
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {m.creditedRepId ? m.creditedRepId.slice(0, 8) + "..." : "Direct"}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button
                          variant="secondary"
                          className="h-8 text-xs"
                          onClick={() => {
                            setCorrectingMerchant(m);
                            setNewRepUserId(m.creditedRepId ?? "");
                          }}
                        >
                          Correct Attribution
                        </Button>
                        <Button
                          variant={m.status === "ACTIVE" ? "destructive" : "primary"}
                          className="h-8 text-xs"
                          onClick={() => toggleStatus(m)}
                        >
                          {m.status === "ACTIVE" ? "Suspend" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Attribution Correction Modal */}
          {correctingMerchant && (
            <Dialog
              open={Boolean(correctingMerchant)}
              onClose={() => setCorrectingMerchant(null)}
              title={`Attribution Correction: ${correctingMerchant.name}`}
            >
              <div className="space-y-4">
                <div className="rounded-lg bg-panel-2 p-3 border border-border text-xs text-muted-foreground space-y-1">
                  <p>
                    <strong className="text-foreground">Audited Operation:</strong> Correcting attribution changes the permanent referral credit for this merchant. An immutable AuditLog entry will be created.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>New Credited Sales Rep</Label>
                  <Select
                    value={newRepUserId}
                    onChange={(e) => setNewRepUserId(e.target.value)}
                  >
                    <option value="">Select a sales rep...</option>
                    {reps.map((rep) => (
                      <option key={rep.userId} value={rep.userId}>
                        {rep.email} ({rep.salesId})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Correction Reason (Required)</Label>
                  <Textarea
                    placeholder="Enter formal justification for attribution change..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="ghost" onClick={() => setCorrectingMerchant(null)} disabled={saving}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleAttributionCorrection}
                    disabled={saving || !newRepUserId || reason.trim().length < 3}
                  >
                    {saving ? "Recording..." : "Apply & Audit Correction"}
                  </Button>
                </div>
              </div>
            </Dialog>
          )}
        </div>
      </Shell>
    </RequireAuth>
  );
}
