import type { ReactNode } from "react";
import Link from "next/link";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";

/**
 * Auth split layout. Left: quiet wave-grid brand panel with the chapter
 * statement (hidden on mobile). Right: the form, set left-aligned in a
 * narrow measure — asymmetric, not a centered card on a wall.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas text-foreground lg:grid-cols-2">
      {/* Left — brand panel */}
      <aside className="relative hidden overflow-hidden border-r border-border lg:block">
        <WaveGridBackground
          colorBase="#141414"
          colorHigh="#3a2a70"
          gridSize={26}
          cubeHeight={0.9}
          waveAmplitude={0.1}
          waveMaxHeight={0.12}
          autoAnimate={false}
          vignette={false}
          className="absolute inset-0 opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_30%_50%,transparent_0%,rgba(18,18,18,0.5)_55%,#121212_100%)]"
        />
        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-12 xl:p-16">
          <Link href="/" className="font-display text-3xl tracking-tight text-foreground">
            Aroma
          </Link>

          <div>
            <p className="mb-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.35em] text-muted-foreground">
              <span className="inline-block h-px w-10 bg-accent-violet-bright/60" aria-hidden="true" />
              02 — Access
            </p>
            <h2 className="font-display text-5xl leading-[1.08] tracking-tight text-foreground xl:text-6xl">
              One account.
              <span className="block italic text-accent-violet-bright">Every role.</span>
            </h2>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-secondary">
              Platform, sales, and merchant workspaces share a single sign-on —
              scoped by role, attributed to the person who made it possible.
            </p>
          </div>

          <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
            Acquisition · Attribution · Catalogue · Subscriptions
          </p>
        </div>
      </aside>

      {/* Right — form */}
      <div className="flex items-center justify-center p-6 sm:p-10 xl:p-16">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center justify-between lg:hidden">
            <Link href="/" className="font-display text-2xl tracking-tight text-foreground">
              Aroma
            </Link>
            <span className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">Access</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
