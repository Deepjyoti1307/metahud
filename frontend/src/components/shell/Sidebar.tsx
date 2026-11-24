"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { visibleNav, workspaceForRole } from "@/lib/nav";
import { useAuth } from "@/lib/auth-context";

/**
 * Collapsible, permission-filtered left sidebar. Nav items are driven by the
 * current role's permission set (via visibleNav) — hiding a control here is
 * convenience only; the backend still enforces every action.
 */
export function Sidebar() {
  const { user, activeMerchantId, memberships } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const active = activeMerchantId ? memberships.find((m) => m.merchantId === activeMerchantId) : memberships[0];
  const items = visibleNav(user.role, active?.permissions ?? []);
  const workspace = workspaceForRole(user.role);

  return (
    <aside className="flex w-60 flex-col border-r border-border bg-panel">
      <div className="flex h-16 items-center gap-2 border-b border-border px-4">
        <span className="text-base font-semibold tracking-tight">Aroma</span>
        <span className="text-xs text-muted-foreground">{workspace.key}</span>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "block rounded-md px-3 py-2 text-sm transition",
                isActive
                  ? "bg-panel-2 text-foreground"
                  : "text-muted-foreground hover:bg-panel-2/60 hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          );
        })}
        {items.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted-foreground">No permitted items</p>
        )}
      </nav>
    </aside>
  );
}
