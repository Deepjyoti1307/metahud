"use client";

import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * The authenticated workspace layout: fixed 64px top bar + collapsible 240px
 * sidebar + flexible content. Mobile collapses the sidebar into a drawer in
 * later polish; Day 1 keeps it simple.
 */
export function Shell({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar title={title} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
