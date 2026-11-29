"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge, EmptyState, Dialog, Select, Label } from "@/components/ui";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { LeadDTO, SalesDashboardDTO } from "@aroma/shared";

export default function LeadsPage() {
  const { user, loading: authLoading } = useAuth();
  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamReps, setTeamReps] = useState<{ userId: string; email: string; salesId: string }[]>([]);

  // Reassignment modal
  const [selectedLead, setSelectedLead] = useState<LeadDTO | null>(null);
  const [newOwnerUserId, setNewOwnerUserId] = useState("");
  const [saving, setSaving] = useState(false);

  const isSalesAdmin = user?.role === "SALES_ADMIN";

  async function loadData() {
    setLoading(true);
    try {
      const [leadsRes, dashRes] = await Promise.all([
        api<LeadDTO[]>("/api/sales/leads"),
        isSalesAdmin ? api<SalesDashboardDTO>("/api/sales/dashboard").catch(() => null) : Promise.resolve(null),
      ]);
      setLeads(leadsRes);
      if (dashRes) {
        setTeamReps(dashRes.team.map((t) => ({ userId: t.userId, email: t.email, salesId: t.salesId })));
      }
    } catch (e) {
      console.error("Failed to load leads", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authLoading || !user) return;
    loadData();
  }, [authLoading, user, isSalesAdmin]);

  async function handleReassign() {
    if (!selectedLead || !newOwnerUserId) return;
    setSaving(true);
    try {
      await api(`/api/sales/leads/${selectedLead.id}/assignment`, {
        method: "PATCH",
        body: JSON.stringify({ newOwnerUserId }),
      });
      setSelectedLead(null);
      await loadData();
    } catch (e) {
      console.error("Failed to reassign follow-up", e);
      alert("Failed to reassign lead follow-up");
    } finally {
      setSaving(false);
    }
  }

  return (
    <RequireAuth>
      <Shell title="Merchant Leads & Follow-up Queue">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {isSalesAdmin
                ? "Full sales pipeline. Reassign follow-up ownership without modifying original attribution credit."
                : "Your assigned follow-ups and referred storefront leads."}
            </p>
          </div>

          {loading ? (
            <Card className="p-8 text-center text-muted-foreground">Loading leads...</Card>
          ) : leads.length === 0 ? (
            <EmptyState
              title="No active leads"
              description="Leads appear here automatically when merchants register or when assigned to you."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-panel">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                  <tr>
                    <th className="px-4 py-3">Merchant</th>
                    <th className="px-4 py-3">Conversion</th>
                    <th className="px-4 py-3">Credited Rep</th>
                    <th className="px-4 py-3">Follow-up Owner</th>
                    <th className="px-4 py-3">Created</th>
                    {isSalesAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-panel-2/50 transition">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{lead.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{lead.slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          className={
                            lead.conversion === "PAID"
                              ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                              : "border-zinc-500/30 text-zinc-400 bg-zinc-500/10"
                          }
                        >
                          {lead.conversion}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {lead.creditedRepId ? lead.creditedRepId.slice(0, 8) + "..." : "Direct / Organic"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">
                        {lead.followUpOwnerId ? lead.followUpOwnerId.slice(0, 8) + "..." : "Unassigned"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </td>
                      {isSalesAdmin && (
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="secondary"
                            className="h-8 text-xs"
                            onClick={() => {
                              setSelectedLead(lead);
                              setNewOwnerUserId(lead.followUpOwnerId ?? "");
                            }}
                          >
                            Reassign
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Reassignment Modal */}
          {selectedLead && (
            <Dialog
              open={Boolean(selectedLead)}
              onClose={() => setSelectedLead(null)}
              title={`Reassign Follow-up: ${selectedLead.name}`}
            >
              <div className="space-y-4">
                <div className="rounded-lg bg-panel-2 p-3 border border-border text-xs text-muted-foreground space-y-1">
                  <p>
                    <strong className="text-foreground">Invariant Notice:</strong> Reassigning the follow-up owner updates operational contact responsibility. The original referral attribution (<span className="font-mono">{selectedLead.creditedRepId ?? "None"}</span>) remains permanently unchanged.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Select New Follow-up Owner</Label>
                  <Select
                    value={newOwnerUserId}
                    onChange={(e) => setNewOwnerUserId(e.target.value)}
                  >
                    <option value="">Select a sales rep...</option>
                    {teamReps.map((rep) => (
                      <option key={rep.userId} value={rep.userId}>
                        {rep.email} ({rep.salesId})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="ghost" onClick={() => setSelectedLead(null)} disabled={saving}>
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={handleReassign} disabled={saving || !newOwnerUserId}>
                    {saving ? "Saving..." : "Confirm Reassignment"}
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
