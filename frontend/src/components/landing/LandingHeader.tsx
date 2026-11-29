import Link from "next/link";
import { SpotlightNavbar } from "@/components/ui/spotlight-navbar";

/**
 * Marketing landing header: brand left, centred spotlight nav pill (About, Features, Pricing).
 * Sits absolute over the hero backdrop.
 */
export function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between px-6 py-6 md:px-8">
        <div className="flex items-center">
          <Link href="/" className="font-display text-2xl tracking-tight text-foreground hover:opacity-90 transition">
            Aroma
          </Link>
        </div>

        <div>
          <SpotlightNavbar
            items={[
              { label: "About", href: "#about" },
              { label: "Features", href: "#features" },
              { label: "Pricing", href: "#pricing" },
            ]}
            className="pt-0"
          />
        </div>

        <div className="hidden sm:block w-[72px]" />
      </div>
    </header>
  );
}
