"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Button, Badge, Dialog, Select, Label, Input, Skeleton } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { BillingDetailsDTO } from "@aroma/shared";

export default function BillingPage() {
  const [data, setData] = React.useState<BillingDetailsDTO | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Simulator modal
  const [simDialogOpen, setSimDialogOpen] = React.useState(false);
  const [simEventType, setSimEventType] = React.useState<string>("RENEWAL_SUCCEEDED");
  const [simEventId, setSimEventId] = React.useState<string>(`evt_${Date.now()}`);
  const [simResult, setSimResult] = React.useState<string | null>(null);

  async function loadBilling() {
    try {
      const res = await api<{ ok: boolean; data: BillingDetailsDTO }>("/api/billing/subscription");
      if (res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error("Failed to load billing:", err);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    loadBilling();
  }, []);

  async function handleCancelSubscription() {
    if (!confirm("Are you sure you want to schedule subscription cancellation at the end of the current period?")) {
      return;
    }
    setActionBusy(true);
    try {
      await api("/api/billing/cancel", { method: "POST" });
      setNotice("Cancellation scheduled at the end of the current billing period.");
      await loadBilling();
    } catch (err) {
      console.error("Cancel failed:", err);
      alert("Failed to cancel subscription.");
    } finally {
      setActionBusy(false);
    }
  }

  async function handlePlanSwitch() {
    if (!data) return;
    const targetPlanId = data.subscription.planId === "plan-starter" ? "plan-pro" : "plan-starter";
    const targetName = targetPlanId === "plan-pro" ? "Pro ($49/mo)" : "Starter ($0/mo)";
    if (!confirm(`Schedule plan change to ${targetName} at next billing cycle?`)) return;

    setActionBusy(true);
    try {
      await api("/api/billing/plan-change", {
        method: "POST",
        body: JSON.stringify({ nextPlanId: targetPlanId }),
      });
      setNotice(`Plan switch scheduled to ${targetName} at period end.`);
      await loadBilling();
    } catch (err) {
      console.error("Plan switch failed:", err);
      alert("Failed to schedule plan change.");
    } finally {
      setActionBusy(false);
    }
  }

  async function triggerSimulatedEvent() {
    if (!data) return;
    setActionBusy(true);
    setSimResult(null);
    try {
      const res = await api<{ ok: boolean; data: any }>("/api/billing/events", {
        method: "POST",
        body: JSON.stringify({
          eventId: simEventId,
          type: simEventType,
          subscriptionId: data.subscription.id,
          payload: { nextPlanId: "plan-pro" },
        }),
      });

      setSimResult(JSON.stringify(res.data, null, 2));
      await loadBilling();
    } catch (err) {
      console.error("Simulator error:", err);
      setSimResult(`Error: ${(err as any)?.message || "Failed"}`);
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <RequireAuth>
      <Shell title="Subscription & Billing">
        <div className="space-y-6">
          {notice && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-400 flex items-center justify-between">
              <span>{notice}</span>
              <button onClick={() => setNotice(null)} className="text-emerald-400">
                ✕
              </button>
            </div>
          )}

          {/* Top Subscription Status Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-panel border-border p-5 space-y-2">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Current Plan
              </span>
              {loading ? (
                <Skeleton className="h-8 w-32 rounded" />
              ) : data ? (
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold font-display text-foreground">
                    {data.subscription.planName}
                  </span>
                  <Badge
                    className={
                      data.subscription.status === "ACTIVE"
                        ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                        : "border-amber-500/30 text-amber-400 bg-amber-500/10"
                    }
                  >
                    {data.subscription.status}
                  </Badge>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">No subscription data</span>
              )}
              <p className="text-xs text-muted-foreground">
                ${data?.subscription.price ?? 0} / {data?.subscription.billingInterval ?? "month"}
              </p>
            </Card>

            <Card className="bg-panel border-border p-5 space-y-2">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Billing Period End
              </span>
              {loading ? (
                <Skeleton className="h-8 w-32 rounded" />
              ) : (
                <div className="text-xl font-bold font-display text-foreground">
                  {data?.subscription.currentPeriodEnd
                    ? new Date(data.subscription.currentPeriodEnd).toLocaleDateString()
                    : "N/A"}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                {data?.subscription.cancelAtPeriodEnd ? (
                  <span className="text-amber-400">Cancels at period end</span>
                ) : (
                  <span>Auto-renews monthly</span>
                )}
              </p>
            </Card>

            <Card className="bg-panel border-border p-5 flex flex-col justify-between">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-mono">
                Actions & Simulator
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                <Button
                  variant="secondary"
                  className="text-xs h-8"
                  onClick={handlePlanSwitch}
                  disabled={actionBusy || loading}
                >
                  {data?.subscription.planId === "plan-starter" ? "Upgrade to Pro" : "Downgrade to Starter"}
                </Button>
                <Button
                  variant="primary"
                  className="text-xs h-8 bg-purple-600 hover:bg-purple-700 text-white"
                  onClick={() => {
                    setSimEventId(`evt_${Date.now()}`);
                    setSimDialogOpen(true);
                  }}
                >
                  ⚡ Payment Simulator
                </Button>
              </div>
            </Card>
          </div>

          {/* Entitlements Checklist */}
          <Card className="bg-panel border-border p-5 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">
              Server-Resolved Entitlements
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { key: "BANNER_UPLOAD", label: "Hero Banner Upload" },
                { key: "MULTI_PHOTO", label: "Multi-photo (Up to 10 photos)" },
                { key: "PRODUCT_VIDEO", label: "Product Video Showcase" },
                { key: "AR_VIEWER", label: "Augmented Reality 3D Viewer" },
                { key: "CUSTOM_THEME", label: "Custom Theme Engine" },
                { key: "ADVANCED_ANALYTICS", label: "Advanced Sales Analytics" },
              ].map((item) => {
                const isGranted = data?.entitlements.includes(item.key);
                return (
                  <div
                    key={item.key}
                    className={`flex items-center gap-2.5 p-3 rounded-lg border text-xs ${
                      isGranted
                        ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                        : "border-border bg-panel-2 text-muted-foreground opacity-60"
                    }`}
                  >
                    <span className={isGranted ? "text-emerald-400 font-bold" : "text-muted-foreground"}>
                      {isGranted ? "✓" : "✕"}
                    </span>
                    <span className="font-medium">{item.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Photos per product limit:{" "}
              <strong className="text-foreground">{data?.limits.photosPerProduct ?? 2} photos</strong> (Starter allows 2, Pro allows 10).
            </p>
          </Card>

          {/* Payment History */}
          <div className="space-y-3">
            <h3 className="text-base font-display text-foreground">Payment History</h3>
            {!data?.payments || data.payments.length === 0 ? (
              <Card className="p-6 text-center text-xs text-muted-foreground">
                No payment transactions recorded yet.
              </Card>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border bg-panel">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Event / Type</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Event ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.payments.map((p) => (
                      <tr key={p.id} className="hover:bg-panel-2/50 transition">
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{p.type}</td>
                        <td className="px-4 py-3 font-mono text-xs text-foreground">${p.amount}</td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              p.status === "SUCCEEDED"
                                ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                                : "border-red-500/30 text-red-400 bg-red-500/10"
                            }
                          >
                            {p.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground truncate max-w-[140px]">
                          {p.eventId || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payment Simulator Modal */}
          <Dialog
            open={simDialogOpen}
            onClose={() => setSimDialogOpen(false)}
            title="⚡ Payment Event Inbox Simulator"
          >
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Simulate inbound payment webhooks across the 7 PRD scenarios. Duplicate event IDs prove strict idempotency.
              </p>

              <div className="space-y-2">
                <Label>Event Scenario</Label>
                <Select
                  value={simEventType}
                  onChange={(e) => setSimEventType(e.target.value)}
                >
                  <option value="FIRST_PAYMENT_SUCCEEDED">1. FIRST_PAYMENT_SUCCEEDED (Activate)</option>
                  <option value="FIRST_PAYMENT_FAILED">2. FIRST_PAYMENT_FAILED (Mark Pending/Failed)</option>
                  <option value="RENEWAL_SUCCEEDED">3. RENEWAL_SUCCEEDED (+30 Days Extension)</option>
                  <option value="RENEWAL_FAILED">4. RENEWAL_FAILED (Mark Past Due)</option>
                  <option value="RETRY_SUCCEEDED">5. RETRY_SUCCEEDED (Restore Active)</option>
                  <option value="CANCEL_REQUESTED">6. CANCEL_REQUESTED (Cancel at period end)</option>
                  <option value="PLAN_CHANGE_SCHEDULED">7. PLAN_CHANGE_SCHEDULED (Schedule Pro)</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Event ID (Keep same to test Idempotency)</Label>
                <div className="flex gap-2">
                  <Input
                    value={simEventId}
                    onChange={(e) => setSimEventId(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="secondary"
                    className="h-10 text-xs shrink-0"
                    onClick={() => setSimEventId(`evt_${Date.now()}`)}
                  >
                    New ID
                  </Button>
                </div>
              </div>

              {simResult && (
                <div className="rounded-lg bg-panel-2 p-3 border border-border">
                  <span className="text-[10px] uppercase font-mono text-muted-foreground block mb-1">
                    Simulator Response:
                  </span>
                  <pre className="text-xs font-mono text-foreground whitespace-pre-wrap">
                    {simResult}
                  </pre>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setSimDialogOpen(false)}>
                  Close
                </Button>
                <Button variant="primary" onClick={triggerSimulatedEvent} disabled={actionBusy}>
                  {actionBusy ? "Dispatching..." : "Dispatch Event"}
                </Button>
              </div>
            </div>
          </Dialog>
        </div>
      </Shell>
    </RequireAuth>
  );
}
