"use client";

import * as React from "react";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import { Card, Input, Badge, EmptyState } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { FeedbackDTO } from "@aroma/shared";

export default function FeedbackInboxPage() {
  const [items, setItems] = React.useState<FeedbackDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    async function load() {
      try {
        const res = await api<{ ok: boolean; data: FeedbackDTO[] }>("/api/feedback");
        if (res.data) {
          setItems(res.data);
        }
      } catch (err) {
        console.error("Failed to load feedback inbox:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = items.filter((f) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (f.name && f.name.toLowerCase().includes(q)) ||
      (f.phone && f.phone.includes(q)) ||
      (f.productName && f.productName.toLowerCase().includes(q)) ||
      f.message.toLowerCase().includes(q)
    );
  });

  return (
    <RequireAuth>
      <Shell title="Customer Inquiries & Feedback">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Direct inquiries submitted by customers browsing your public storefront.
            </p>
            <div className="w-full sm:w-72">
              <Input
                type="search"
                placeholder="Search messages, names, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-panel-2 text-sm"
              />
            </div>
          </div>

          {loading ? (
            <Card className="p-8 text-center text-muted-foreground">Loading inquiries...</Card>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No customer feedback yet"
              description="Inquiries submitted via your storefront contact form will appear here with product references."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-panel">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-panel-2">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-panel-2/50 transition">
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleDateString()} at{" "}
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {item.name || "Anonymous Customer"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {item.phone || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {item.productName ? (
                          <Badge className="border-purple-500/30 text-purple-400 bg-purple-500/10 text-xs truncate max-w-[180px]">
                            {item.productName}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">General Store</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground max-w-md">
                        <p className="line-clamp-2 hover:line-clamp-none transition-all">
                          {item.message}
                        </p>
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
