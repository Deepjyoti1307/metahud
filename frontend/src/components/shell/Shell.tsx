"use client";

import * as React from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

/**
 * Workspace shell: collapsible sidebar (hamburger toggle) + top bar + content.
 * Desktop: sidebar toggles between 256px and 64px (icons only).
 * Mobile: sidebar becomes a fixed drawer with a backdrop.
 */
export function Shell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const [open, setOpen] = React.useState(true);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-[#09090b] text-zinc-50">
      <Sidebar open={open} mobileOpen={mobileOpen} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          title={title}
          onToggleSidebar={() => {
            setOpen((v) => !v);
            setMobileOpen(true);
          }}
        />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}
    </div>
  );
}
