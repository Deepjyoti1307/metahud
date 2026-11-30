"use client";

import * as React from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * Workspace shell: a persistent left-hand glass panel (open by default) that
 * the TopBar hamburger collapses, with main content on the right. Below `md`
 * the panel becomes an off-canvas drawer with a backdrop.
 */
export function Shell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const [open, setOpen] = React.useState(true);

  return (
    <div className="relative min-h-screen bg-[#09090b] text-zinc-50">
      {/* Ambient glows behind the glass panel */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
      >
        <div className="absolute -left-40 top-0 h-[32rem] w-[32rem] rounded-full bg-purple-600/10 blur-[120px]" />
        <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-violet-500/[0.06] blur-[100px]" />
      </div>

      <div className="relative flex min-h-screen">
        <Sidebar open={open} onClose={() => setOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TopBar title={title} onToggleSidebar={() => setOpen((v) => !v)} />
          <main className="flex-1 overflow-y-auto p-6">
            <div className="mx-auto max-w-[1360px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
