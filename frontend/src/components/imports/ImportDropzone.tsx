"use client";

import React, { useRef, useState } from "react";
import { Button } from "../ui";

interface ImportDropzoneProps {
  onFileSelect: (file: File) => void;
  uploading: boolean;
  disabled?: boolean;
}

export function ImportDropzone({ onFileSelect, uploading, disabled }: ImportDropzoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !uploading) setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".csv") || file.name.endsWith(".xlsx"))) {
      onFileSelect(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-xl border-2 border-dashed p-8 text-center transition-all ${
        dragOver
          ? "border-accent-violet-bright bg-panel-2/50 scale-[1.01]"
          : "border-border bg-panel/50 hover:border-border-subtle hover:bg-panel"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv, .xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, text/csv"
        onChange={handleChange}
        disabled={disabled || uploading}
        className="hidden"
      />

      <div className="mx-auto flex max-w-md flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-panel-2 text-foreground mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>

        <h3 className="font-serif text-lg font-normal text-foreground">
          {uploading ? "Processing catalog import…" : "Upload catalogue file"}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Drop your .csv or .xlsx file here, or click to browse. Max file size: 10MB.
        </p>

        <div className="mt-4 flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
                Importing…
              </span>
            ) : (
              "Browse file"
            )}
          </Button>
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground/60">
          Required headers: <code className="text-secondary font-mono">sku, name, category, subcategory, price, stock</code>
        </p>
      </div>
    </div>
  );
}
