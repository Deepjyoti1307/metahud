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
  ChevronDown,
  X,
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

/**
 * Persistent left-hand navigation panel.
 *  - Desktop: an in-flow glass column on the left edge, shown full by default;
 *    the TopBar hamburger collapses it to zero width.
 *  - Mobile: an off-canvas drawer sliding in from the left with a backdrop.
 */
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, activeMerchantId, memberships, selectMerchant, logout } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const active = activeMerchantId
    ? memberships.find((m) => m.merchantId === activeMerchantId)
    : memberships[0];
  const items = visibleNav(user.role, active?.permissions ?? []);
  const workspace = workspaceForRole(user.role);

  return (
    <>
      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      {/* Panel */}
      <aside
        className={cn(
          "inset-y-0 left-0 flex flex-col border-r border-white/[0.08] bg-[#0e0e14]/60 backdrop-blur-2xl shadow-[inset_1px_0_0_rgba(255,255,255,0.04)]",
          "fixed z-50 w-72 transition-transform duration-300 ease-in-out",
          open ? "translate-x-0" : "-translate-x-full",
          "md:static md:z-auto md:shrink-0 md:transition-[width] md:duration-300",
          open ? "md:w-72" : "md:overflow-hidden md:border-r-0 md:w-0",
        )}
        aria-hidden={!open}
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-zinc-100">Aroma</span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {workspace.key}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Store selector — merchant roles with more than one store */}
        {workspace.key === "merchant" && memberships.length > 1 && (
          <div className="border-b border-white/[0.08] p-4">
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
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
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
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  isActive
                    ? "bg-white/[0.06] font-medium text-white"
                    : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-100",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
          {items.length === 0 && (
            <p className="px-3 py-4 text-xs text-zinc-500">No permitted routes</p>
          )}
        </nav>

        {/* User footer */}
        <div className="shrink-0 border-t border-white/[0.08] p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-600/20 text-xs font-semibold text-purple-300">
              {user.email.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-zinc-200">{user.email}</p>
            </div>
            <button
              onClick={logout}
              aria-label="Log out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
