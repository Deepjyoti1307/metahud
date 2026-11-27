import React from "react";
import type { ImportJobDTO } from "@aroma/shared";
import { Badge } from "../ui";

interface ImportHistoryTableProps {
  jobs: ImportJobDTO[];
  onSelectJob: (job: ImportJobDTO) => void;
  selectedJobId?: string;
}

export function ImportHistoryTable({ jobs, onSelectJob, selectedJobId }: ImportHistoryTableProps) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-panel p-8 text-center text-xs text-muted-foreground">
        No import jobs executed yet.
      </div>
    );
  }

  const getStatusBadge = (status: ImportJobDTO["status"]) => {
    switch (status) {
      case "COMPLETED":
        return <Badge className="border-emerald-500/30 text-emerald-400 bg-emerald-500/10">Completed</Badge>;
      case "COMPLETED_WITH_ERRORS":
        return <Badge className="border-amber-400/30 text-amber-400 bg-amber-400/10">Errors</Badge>;
      case "PROCESSING":
        return <Badge className="border-accent-violet-bright/30 text-accent-violet-bright bg-accent-violet-bright/10">Processing</Badge>;
      case "FAILED":
        return <Badge className="border-destructive/30 text-destructive bg-destructive/10">Failed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-panel">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-panel-2/50 text-xs text-muted-foreground uppercase tracking-wider">
          <tr>
            <th className="px-4 py-3 font-medium">File Name</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Rows</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="px-4 py-3 font-medium">Rejected</th>
            <th className="px-4 py-3 font-medium text-right">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {jobs.map((job) => {
            const isSelected = job.id === selectedJobId;
            return (
              <tr
                key={job.id}
                onClick={() => onSelectJob(job)}
                className={`cursor-pointer transition-colors ${
                  isSelected ? "bg-panel-2" : "hover:bg-panel-2/40"
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground text-xs">{job.fileName}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{job.fileType}</td>
                <td className="px-4 py-3">{getStatusBadge(job.status)}</td>
                <td className="px-4 py-3 text-xs">{job.totals?.total ?? 0}</td>
                <td className="px-4 py-3 text-xs text-accent-violet-bright">+{job.totals?.created ?? 0}</td>
                <td className="px-4 py-3 text-xs text-amber-400">{job.totals?.updated ?? 0}</td>
                <td className="px-4 py-3 text-xs text-destructive">{job.totals?.rejected ?? 0}</td>
                <td className="px-4 py-3 text-right text-[11px] text-muted-foreground font-mono">
                  {new Date(job.createdAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
