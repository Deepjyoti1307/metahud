"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Package,
  FolderTree,
  UploadCloud,
  Palette,
  Image as ImageIcon,
  MessageSquare,
  Users,
  CreditCard,
  Share2,
  Target,
  BarChart3,
  Store,
  Shield,
  FileText,
  Briefcase,
  LogOut,
  ExternalLink,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { visibleNav, workspaceForRole } from "@/lib/nav";
import { useAuth } from "@/lib/auth-context";

const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Catalog: Package,
  Categories: FolderTree,
  Imports: UploadCloud,
  Theme: Palette,
  Media: ImageIcon,
  Feedback: MessageSquare,
  Staff: Users,
  Billing: CreditCard,
  Dashboard: BarChart3,
  Referrals: Share2,
  Leads: Target,
  Team: Users,
  Merchants: Store,
  Sales: Briefcase,
  Audit: FileText,
  Governance: Shield,
};

export function Sidebar({ open, mobileOpen }: { open: boolean; mobileOpen: boolean }) {
  const { user, activeMerchantId, memberships, selectMerchant, logout } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const active = activeMerchantId
    ? memberships.find((m) => m.merchantId === activeMerchantId)
    : memberships[0];
  const items = visibleNav(user.role, active?.permissions ?? []);
  const workspace = workspaceForRole(user.role);
  const storeSlug = active?.merchant?.slug ?? "furniture";

  const isMerchant = workspace.key === "merchant";

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.06] bg-[#0c0c11] transition-transform duration-300 ease-in-out",
        "-translate-x-full",
        mobileOpen && "translate-x-0",
        "md:relative md:translate-x-0 md:transition-[width] md:duration-300",
        open ? "md:w-64" : "md:w-16",
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-white/[0.06]",
          open ? "justify-between px-5" : "justify-center px-2",
        )}
      >
        {open && (
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-600/20">
              <Sparkles className="h-4 w-4 text-purple-300" />
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              Aroma
            </span>
          </Link>
        )}
        {!open && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-600/20">
            <Sparkles className="h-4 w-4 text-purple-300" />
          </span>
        )}
        {open && (
          <span className="text-[11px] font-medium text-zinc-500">{workspace.key}</span>
        )}
      </div>

      {/* Store selector — expanded merchant view only */}
      {open && isMerchant && (
        <div className="px-3 pb-2 pt-3">
          {memberships.length > 1 ? (
            <div className="relative">
              <select
                value={activeMerchantId ?? ""}
                onChange={(e) => selectMerchant(e.target.value)}
                className="w-full appearance-none rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-zinc-200 outline-none transition-colors hover:border-white/20"
                aria-label="Store"
              >
                {memberships.map((m) => (
                  <option key={m.merchantId} value={m.merchantId}>
                    {m.merchant?.name ?? "Store"}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            </div>
          ) : (
            <div className="flex items-center gap-2 px-2">
              <span className="h-2 w-2 rounded-full bg-purple-400" />
              <span className="truncate text-sm font-medium text-zinc-200">
                {active?.merchant?.name ?? "Store"}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Nav */}
      <nav className={cn("flex-1 space-y-1 overflow-y-auto p-3", open ? "" : "px-2")}>
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/sales" &&
              item.href !== "/app" &&
              item.href !== "/platform" &&
              pathname.startsWith(item.href + "/"));
          const Icon = NAV_ICONS[item.label] ?? Package;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={!open ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                open ? "" : "justify-center px-0",
                isActive
                  ? "bg-white/[0.06] font-medium text-white"
                  : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-100",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {open && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
        {items.length === 0 && open && (
          <p className="px-3 py-4 text-xs text-zinc-500">No permitted routes</p>
        )}
      </nav>

      {/* Footer */}
      <div
        className={cn(
          "flex items-center border-t border-white/[0.06]",
          open ? "gap-2.5 px-5 py-4" : "justify-center px-2 py-4",
        )}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-600/20 text-xs font-semibold text-purple-300">
          {user.email.substring(0, 2).toUpperCase()}
        </div>
        {open && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-zinc-200">{user.email}</p>
            <p className="truncate text-[11px] text-zinc-500">
              {user.role.replace(/_/g, " ").toLowerCase()}
            </p>
          </div>
        )}
        <button
          onClick={logout}
          aria-label="Log out"
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:text-red-400",
            open ? "ml-auto" : "absolute right-1",
          )}
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      {open && isMerchant && (
        <div className="border-t border-white/[0.06] px-3 py-3">
          <Link
            href={`/s/${storeSlug}`}
            target="_blank"
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View live store
          </Link>
        </div>
      )}
    </aside>
  );
}
