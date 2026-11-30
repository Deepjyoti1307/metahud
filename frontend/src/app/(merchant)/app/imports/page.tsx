"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api, getAccessToken } from "@/lib/api-client";
import { Shell } from "@/components/shell/Shell";
import { RequireAuth } from "@/components/shell/RequireAuth";
import type { ImportJobDTO, ImportRowResultDTO } from "@aroma/shared";
import {
  ImportDropzone,
  ImportMetrics,
  RejectionTable,
  ImportHistoryTable,
} from "@/components/imports";

export default function ImportsPage() {
  const { user, activeMerchantId } = useAuth();
  const [jobs, setJobs] = useState<ImportJobDTO[]>([]);
  const [selectedJob, setSelectedJob] = useState<ImportJobDTO | null>(null);
  const [rejections, setRejections] = useState<ImportRowResultDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = async () => {
    if (!activeMerchantId) return;
    try {
      setLoading(true);
      const res = await api<{ ok: boolean; data: ImportJobDTO[] }>("/api/imports", {
        merchantId: activeMerchantId,
      });
      setJobs(res.data);
      if (res.data.length > 0 && !selectedJob) {
        selectJob(res.data[0]);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load import jobs");
    } finally {
      setLoading(false);
    }
  };

  const selectJob = async (job: ImportJobDTO) => {
    if (!activeMerchantId) return;
    setSelectedJob(job);
    if (job.totals.rejected > 0) {
      try {
        const res = await api<{ ok: boolean; data: ImportRowResultDTO[] }>(
          `/api/imports/${job.id}/results?status=REJECTED`,
          { merchantId: activeMerchantId },
        );
        setRejections(res.data);
      } catch (err) {
        console.error("Failed to load rejections:", err);
        setRejections([]);
      }
    } else {
      setRejections([]);
    }
  };

  useEffect(() => {
    if (activeMerchantId) {
      fetchJobs();
    }
  }, [activeMerchantId]);

  const handleFileUpload = async (file: File) => {
    if (!activeMerchantId) {
      setError("No active store selected");
      return;
    }
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    const token = getAccessToken();

    try {
      const response = await fetch(`${apiUrl}/api/imports`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(activeMerchantId ? { "x-merchant-id": activeMerchantId } : {}),
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || "Import upload failed");
      }

      // Refresh jobs list and select newest
      const updatedJobsRes = await api<{ ok: boolean; data: ImportJobDTO[] }>("/api/imports", {
        merchantId: activeMerchantId,
      });
      setJobs(updatedJobsRes.data);
      const newJob = updatedJobsRes.data.find((j) => j.id === data.data.id) || data.data;
      await selectJob(newJob);
    } catch (err: any) {
      setError(err.message || "Import failed. Please check file format.");
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadCsv = async () => {
    if (!selectedJob) return;
    setDownloading(true);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    const token = getAccessToken();

    try {
      const response = await fetch(`${apiUrl}/api/imports/${selectedJob.id}/rejection-csv`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(activeMerchantId ? { "x-merchant-id": activeMerchantId } : {}),
        },
      });

      if (!response.ok) throw new Error("Failed to download rejection report");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rejections-${selectedJob.id.slice(0, 8)}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      alert(err.message || "Failed to download rejection CSV");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <RequireAuth>
      <Shell title="Bulk Catalogue Import">
        <div className="space-y-8 pb-8">
          <div>
            <h1 className="font-serif text-3xl font-normal text-foreground">Bulk Catalogue Import</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Import thousands of products with automatic category resolution, duplicate SKU detection, and instant rejection reporting.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="underline ml-4">
                Dismiss
              </button>
            </div>
          )}

          {/* Upload Dropzone */}
          <ImportDropzone onFileSelect={handleFileUpload} uploading={uploading} />

          {/* Latest / Selected Job Details */}
          {selectedJob && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl text-foreground flex items-center gap-2">
                  Import Result: <span className="font-mono text-sm text-secondary">{selectedJob.fileName}</span>
                </h2>
                <span className="text-xs font-mono text-muted-foreground">
                  {new Date(selectedJob.createdAt).toLocaleString()}
                </span>
              </div>

              <ImportMetrics totals={selectedJob.totals} />

              {/* Rejection Details */}
              <RejectionTable
                jobId={selectedJob.id}
                rejectedRows={rejections}
                onDownloadCsv={handleDownloadCsv}
                downloading={downloading}
              />
            </div>
          )}

          {/* Import History */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-serif text-lg text-foreground">Import History</h3>
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground">Loading history…</div>
            ) : (
              <ImportHistoryTable
                jobs={jobs}
                onSelectJob={selectJob}
                selectedJobId={selectedJob?.id}
              />
            )}
          </div>
        </div>
      </Shell>
    </RequireAuth>
  );
}
