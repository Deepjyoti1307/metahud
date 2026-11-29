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

// Map labels to distinctive Lucide icons
const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  // Merchant
  Catalog: Package,
  Categories: FolderTree,
  Imports: UploadCloud,
  Theme: Palette,
  Media: ImageIcon,
  Feedback: MessageSquare,
  Staff: Users,
  Billing: CreditCard,
  // Sales
  Dashboard: BarChart3,
  Referrals: Share2,
  Leads: Target,
  Team: Users,
  // Platform
  Merchants: Store,
  Sales: Briefcase,
  Audit: FileText,
};

const WORKSPACE_THEMES = {
  platform: {
    badge: "Platform Admin",
    badgeColor: "border-purple-500/30 bg-purple-500/10 text-purple-300",
    activeGlow: "bg-purple-600/15 text-purple-200 border border-purple-500/20",
    dot: "bg-purple-400",
  },
  sales: {
    badge: "Sales Partner Hub",
    badgeColor: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    activeGlow: "bg-emerald-600/15 text-emerald-200 border border-emerald-500/20",
    dot: "bg-emerald-400",
  },
  merchant: {
    badge: "Merchant Studio",
    badgeColor: "border-blue-500/30 bg-blue-500/10 text-blue-300",
    activeGlow: "bg-blue-600/15 text-blue-200 border border-blue-500/20",
    dot: "bg-blue-400",
  },
};

export function Sidebar() {
  const { user, activeMerchantId, memberships, selectMerchant, logout } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const active = activeMerchantId
    ? memberships.find((m) => m.merchantId === activeMerchantId)
    : memberships[0];
  const items = visibleNav(user.role, active?.permissions ?? []);
  const workspace = workspaceForRole(user.role);
  const theme = WORKSPACE_THEMES[workspace.key];

  const storeSlug = active?.merchant?.slug ?? "furniture";

  return (
    <aside className="flex w-64 flex-col border-r border-white/[0.08] bg-[#0c0c11] text-zinc-300 select-none">
      {/* ── 1. BRAND HEADER ────────────────────────────────────────── */}
      <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/40 bg-gradient-to-br from-purple-600/30 to-violet-900/40 shadow-[0_0_15px_rgba(168,85,247,0.25)] group-hover:scale-105 transition-transform">
            <Sparkles className="h-4 w-4 text-purple-300" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-lg tracking-tight text-white group-hover:text-purple-200 transition-colors">
              Aroma
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 -mt-1">
              Store Engine
            </span>
          </div>
        </Link>

        {/* Role Pill */}
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider border",
            theme.badgeColor,
          )}
        >
          {workspace.key}
        </span>
      </div>

      {/* ── 2. STORE SELECTOR (MERCHANT WORKSPACE) ──────────────────── */}
      {workspace.key === "merchant" && (
        <div className="border-b border-white/[0.06] p-3.5">
          <div className="rounded-xl border border-white/[0.08] bg-zinc-900/60 p-2.5 backdrop-blur-md">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Active Store
              </span>
              <Link
                href={`/s/${storeSlug}`}
                target="_blank"
                className="flex items-center gap-1 text-[10px] font-mono text-purple-400 hover:text-purple-300 transition"
              >
                <span>Live View</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </Link>
            </div>

            {memberships.length > 1 ? (
              <div className="relative">
                <select
                  value={activeMerchantId ?? ""}
                  onChange={(e) => selectMerchant(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-white/[0.08] bg-black/60 px-3 py-1.5 text-xs text-white outline-none cursor-pointer hover:border-white/20 transition"
                >
                  {memberships.map((m) => (
                    <option key={m.merchantId} value={m.merchantId}>
                      {m.merchant?.name ?? "Store"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full", theme.dot)} />
                <span className="text-xs font-medium text-white truncate">
                  {active?.merchant?.name ?? "Demo Furniture"}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 3. NAVIGATION LINKS ────────────────────────────────────── */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3 scrollbar-none">
        <p className="px-3 pt-2 pb-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500">
          Navigation
        </p>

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
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all duration-200",
                isActive
                  ? theme.activeGlow
                  : "text-zinc-400 hover:bg-white/[0.05] hover:text-white",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  isActive
                    ? "text-white"
                    : "text-zinc-500 group-hover:text-zinc-300",
                )}
              />
              <span className="truncate">{item.label}</span>

              {isActive && (
                <span
                  className={cn(
                    "ml-auto h-1.5 w-1.5 rounded-full",
                    theme.dot,
                  )}
                />
              )}
            </Link>
          );
        })}

        {items.length === 0 && (
          <p className="px-3 py-4 text-xs text-zinc-500 font-mono">
            No permitted routes
          </p>
        )}
      </nav>

      {/* ── 4. USER PROFILE & LOGOUT FOOTER ─────────────────────────── */}
      <div className="border-t border-white/[0.08] p-3.5 bg-[#09090b]/80">
        <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-zinc-900/40 p-2.5">
          {/* Avatar & Email */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-300 font-mono">
              {user.email.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="truncate text-xs font-medium text-white">
                {user.email}
              </span>
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider truncate">
                {user.role.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={logout}
            title="Log out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
