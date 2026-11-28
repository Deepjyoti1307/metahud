import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";
import { Button, LiquidMetalButton } from "@/components/ui";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { UniversalFooter } from "@/components/landing/UniversalFooter";

const CAPABILITIES = [
  { n: "01", label: "Merchant acquisition" },
  { n: "02", label: "Sales attribution" },
  { n: "03", label: "Catalogue publishing" },
  { n: "04", label: "Subscriptions" },
];

/**
 * Landing hero. The wave-grid is treated as a fine ambient texture (small,
 * flat cubes, low opacity) so the type does the work — not a chunky 3D wall.
 * Composition: big Newsreader headline left, lede + one CTA, then a
 * structured capability rail pinned to the bottom of the section.
 */
export default function HomePage() {
  return (
    <main className="bg-canvas text-foreground">
      <LandingHeader />

      <section className="relative flex min-h-screen flex-col overflow-hidden">
        {/* Ambient background layer (pure backdrop — content sits above it). */}
        <div className="absolute inset-0" aria-hidden="true">
          <WaveGridBackground
            colorBase="#0f0f11"
            colorHigh="#4D2F87"
            gridSize={46}
            cubeHeight={0.45}
            waveAmplitude={0.22}
            waveMaxHeight={0.24}
            autoAnimate
            vignette
            className="opacity-60"
          />
          {/* Scrim: keep type legible + blend the grid into the canvas. */}
          <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_25%_25%,transparent_0%,rgba(18,18,18,0.45)_52%,#121212_100%)]" />
          {/* Top band keeps the nav visually separated from the hero. */}
          <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-canvas via-canvas/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent" />
        </div>

        {/* Content — editorial two-column spread. */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-center px-6 pb-12 pt-32 md:px-10">
          <div className="grid grid-cols-12 items-end gap-x-8 gap-y-10">
            {/* Left — display promise + lede + one CTA */}
            <div className="col-span-12 lg:col-span-7">
              <p className="mb-7 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.35em] text-muted-foreground">
                <span className="inline-block h-px w-10 bg-accent-violet-bright/70" aria-hidden="true" />
                Multi-tenant catalogue platform
              </p>
              <h1 className="font-display text-[3.25rem] leading-[1.02] tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-[5.75rem]">
                Catalogues that
                <span className="block italic text-accent-violet-bright">
                  read like a store.
                </span>
              </h1>
              <p className="mt-7 max-w-md text-base leading-relaxed text-secondary sm:text-lg">
                One platform across merchant acquisition, sales attribution,
                catalogue publishing, and subscription management — so every
                product is found, sold, and remembered.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-5">
                <Link href="/signup">
                  <LiquidMetalButton
                    icon={<ArrowRight className="w-4 h-4 text-accent-violet-bright" />}
                    metalConfig={{
                      colorBack: "#3b82f6",
                      colorTint: "#93c5fd",
                    }}
                  >
                    Create a store
                  </LiquidMetalButton>
                </Link>
                <Link
                  href="/login"
                  className="group text-sm font-medium text-foreground"
                >
                  <span className="relative">
                    Sign in
                    <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-foreground transition-transform duration-300 group-hover:scale-x-100" />
                  </span>
                </Link>
              </div>
            </div>

            {/* Right — numbered index panel, fills the dead space. */}
            <div className="col-span-12 lg:col-span-4 lg:col-start-8 lg:pl-8">
              <div className="border-t hairline">
                {CAPABILITIES.map((c) => (
                  <a
                    key={c.n}
                    href={`#${c.label.toLowerCase().replace(/\s+/g, "-")}`}
                    className="group flex items-baseline gap-4 border-b border-border/60 py-5 transition-colors hover:bg-panel/40"
                  >
                    <span className="font-display text-base italic text-accent-violet-bright">
                      {c.n}
                    </span>
                    <span className="text-sm text-secondary transition-colors group-hover:text-foreground">
                      {c.label}
                    </span>
                    <span className="ml-auto text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      →
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom rail — scroll cue pinned to the section bottom. */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1360px] items-center justify-between px-6 pb-8 md:px-10">
          <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
            The index — four disciplines, one platform
          </p>
          <a
            href="#footer"
            className="group flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.25em] text-secondary transition-colors hover:text-foreground"
          >
            Scroll
            <span className="inline-block transition-transform duration-300 group-hover:translate-y-0.5">↓</span>
          </a>
        </div>
      </section>

      <UniversalFooter />
    </main>
  );
}
