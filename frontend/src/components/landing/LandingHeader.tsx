import Link from "next/link";
import { SpotlightNavbar } from "@/components/ui/spotlight-navbar";
import { ArrowUpRight } from "lucide-react";

/**
 * Marketing landing header: brand left, centred spotlight nav pill, auth
 * action right. Sits absolute over the wave-grid hero with glassmorphic styling.
 */
export function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between px-6 py-6 md:px-8">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-display text-2xl tracking-tight text-foreground hover:opacity-90 transition">
            Aroma
          </Link>
          <span className="hidden sm:inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-accent-violet-bright">
            v2.4 Multi-tenant
          </span>
        </div>

        <div className="hidden md:block">
          <SpotlightNavbar
            items={[
              { label: "Capabilities", href: "#capabilities" },
              { label: "Architecture", href: "#architecture" },
              { label: "Showcase", href: "#showcase" },
              { label: "Demo Accounts", href: "#personas" },
            ]}
            className="pt-0"
          />
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-xs font-medium text-zinc-300 hover:text-white transition px-3 py-1.5 rounded-lg hover:bg-white/[0.05]"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="group inline-flex items-center gap-1.5 rounded-full border border-accent-violet-bright/40 bg-accent-violet-bright/10 px-4 py-1.5 text-xs font-medium text-accent-violet-bright transition-all duration-300 hover:border-accent-violet-bright hover:bg-accent-violet-bright hover:text-white shadow-[0_0_20px_rgba(168,85,247,0.15)] hover:shadow-[0_0_25px_rgba(168,85,247,0.4)]"
          >
            <span>Launch Demo</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
