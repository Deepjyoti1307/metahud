"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

/**
 * Top bar: hamburger + page title on the left, user email on the right.
 * No decorative badges, no fake search, no latency readouts.
 */
export function TopBar({
  title,
  onToggleSidebar,
}: {
  title?: string;
  onToggleSidebar: () => void;
}) {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#09090b] px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-100"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="truncate text-sm font-medium text-zinc-100">
          {title ?? friendlyTitle(pathname)}
        </h1>
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <span className="hidden truncate text-xs text-zinc-500 sm:block">
          {user.email}
        </span>
      </div>
    </header>
  );
}

/** Derive a human title from the route when the page doesn't pass one. */
function friendlyTitle(pathname: string): string {
  const last = pathname.split("/").filter(Boolean).pop() ?? "Workspace";
  if (last === "app") return "Overview";
  return last.charAt(0).toUpperCase() + last.slice(1);
}
