import React from "react";
import type { ImportRowResultDTO } from "@aroma/shared";
import { Badge, Button } from "../ui";

interface RejectionTableProps {
  jobId: string;
  rejectedRows: ImportRowResultDTO[];
  onDownloadCsv: () => void;
  downloading?: boolean;
}

export function RejectionTable({ jobId, rejectedRows, onDownloadCsv, downloading }: RejectionTableProps) {
  if (rejectedRows.length === 0) return null;

  return (
    <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div>
          <h4 className="font-serif text-base text-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-destructive" />
            Rejections & Validation Errors ({rejectedRows.length})
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            These rows were skipped while valid rows were imported successfully.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={onDownloadCsv}
          disabled={downloading}
          className="text-xs h-8"
        >
          {downloading ? "Downloading…" : "Download Rejection Report (.csv)"}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-panel-2/50 text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium w-16">Row</th>
              <th className="px-4 py-3 font-medium w-36">SKU</th>
              <th className="px-4 py-3 font-medium">Error Reason</th>
              <th className="px-4 py-3 font-medium w-24 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rejectedRows.slice(0, 20).map((r) => (
              <tr key={r.id} className="hover:bg-panel-2/30 transition">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{r.rowNumber}</td>
                <td className="px-4 py-3 font-mono text-xs text-foreground font-medium">{r.sku || "—"}</td>
                <td className="px-4 py-3 text-xs text-destructive">{r.reason || "Validation failed"}</td>
                <td className="px-4 py-3 text-right">
                  <Badge className="border-destructive/30 text-destructive bg-destructive/10">REJECTED</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rejectedRows.length > 20 && (
          <div className="p-2.5 text-center text-[11px] text-muted-foreground border-t border-border">
            Showing first 20 rejections. Download the CSV report to view all {rejectedRows.length} errors.
          </div>
        )}
      </div>
    </div>
  );
}
