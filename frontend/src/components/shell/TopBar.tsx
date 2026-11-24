"use client";

import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui";

/**
 * Top bar: workspace title / store switcher (when the user has >1 store),
 * user email, and logout. Client roles with several memberships get a store
 * switcher that updates the active tenant context.
 */
export function TopBar({ title }: { title?: string }) {
  const { user, memberships, activeMerchantId, selectMerchant, logout } = useAuth();
  if (!user) return null;

  const activeStore = activeMerchantId
    ? memberships.find((m) => m.merchantId === activeMerchantId)?.merchant?.name
    : undefined;

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-panel px-4">
      <div className="min-w-0">
        <h1 className="truncate text-sm font-semibold">{title ?? "Workspace"}</h1>
      </div>

      <div className="flex items-center gap-3">
        {memberships.length > 1 && (
          <select
            value={activeMerchantId ?? ""}
            onChange={(e) => selectMerchant(e.target.value)}
            className="h-9 rounded-md border border-input bg-input px-2 text-sm"
            aria-label="Store switcher"
          >
            {memberships.map((m) => (
              <option key={m.merchantId} value={m.merchantId}>
                {m.merchant?.name ?? "Store"}
              </option>
            ))}
          </select>
        )}
        {memberships.length === 1 && activeStore && (
          <span className="text-xs text-muted-foreground">{activeStore}</span>
        )}

        <div className="flex items-center gap-2 border-l border-border pl-3">
          <span className="hidden max-w-[10rem] truncate text-xs text-muted-foreground sm:block">
            {user.email}
          </span>
          <Button variant="ghost" className="h-9 w-9 px-0" onClick={logout} aria-label="Log out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
