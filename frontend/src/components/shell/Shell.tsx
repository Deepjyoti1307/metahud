"use client";

import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * Capitalio-inspired workspace shell:
 * - Collapsible, role-themed glass Sidebar
 * - Breadcrumbs, performance benchmark, and search TopBar
 * - Polished obsidian workspace canvas with smooth scrolling
 */
export function Shell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="flex min-h-screen bg-[#09090b] text-[#fafafa] selection:bg-purple-500/30 selection:text-purple-200">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <TopBar title={title} />
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-gradient-to-b from-[#09090b] to-[#0d0d12]">
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
