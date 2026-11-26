import Link from "next/link";
import { SpotlightNavbar } from "@/components/ui/spotlight-navbar";

/**
 * Marketing landing header: brand left, centred spotlight nav pill, auth
 * action right. Sits absolute over the wave-grid hero. The SpotlightNavbar
 * is dark-themed via the root `class="dark"` + next-themes, so its pill is
 * a dark glass capsule with a white spotlight — consistent with the Steep
 * dark scheme.
 */
export function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div className="mx-auto grid max-w-[1360px] grid-cols-[1fr_auto_1fr] items-center px-6 py-6 md:px-8">
        <div className="flex justify-start">
          <Link href="/" className="font-display text-2xl tracking-tight text-foreground">
            Aroma
          </Link>
        </div>

        <SpotlightNavbar
          items={[
            { label: "Features", href: "#features" },
            { label: "Pricing", href: "#pricing" },
            { label: "About", href: "#about" },
          ]}
          className="pt-0"
        />

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/login"
            className="hidden rounded-capsule px-4 py-2 text-sm font-medium text-foreground transition-colors hover:text-muted-foreground sm:inline-block"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-capsule bg-primary text-primary-foreground px-5 py-2.5 text-sm font-medium transition-all hover:opacity-90 active:scale-95"
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
