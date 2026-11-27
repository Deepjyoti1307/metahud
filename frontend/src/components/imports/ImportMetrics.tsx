import React from "react";
import type { ImportJobTotals } from "@aroma/shared";

interface ImportMetricsProps {
  totals: ImportJobTotals;
}

export function ImportMetrics({ totals }: ImportMetricsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <div className="rounded-lg border border-border bg-panel p-3.5">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Total Rows</p>
        <p className="mt-1 text-2xl font-serif text-foreground">{totals.total}</p>
      </div>
      <div className="rounded-lg border border-border bg-panel p-3.5">
        <p className="text-[10px] font-medium uppercase tracking-wider text-accent-violet-bright">Created</p>
        <p className="mt-1 text-2xl font-serif text-foreground">+{totals.created}</p>
      </div>
      <div className="rounded-lg border border-border bg-panel p-3.5">
        <p className="text-[10px] font-medium uppercase tracking-wider text-amber-400">Updated</p>
        <p className="mt-1 text-2xl font-serif text-foreground">{totals.updated}</p>
      </div>
      <div className="rounded-lg border border-border bg-panel p-3.5">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Unchanged</p>
        <p className="mt-1 text-2xl font-serif text-foreground">{totals.unchanged}</p>
      </div>
      <div className="rounded-lg border border-border bg-panel p-3.5">
        <p className="text-[10px] font-medium uppercase tracking-wider text-destructive">Rejected</p>
        <p className="mt-1 text-2xl font-serif text-foreground">{totals.rejected}</p>
      </div>
    </div>
  );
}
