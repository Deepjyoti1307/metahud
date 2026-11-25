import Link from "next/link";
import { WaveGridBackground } from "@/components/ui/wave-grid-background";
import { Button } from "@/components/ui";

/**
 * Landing entry. Full-bleed wave-grid hero in the Steep dark scheme
 * (near-black base, #4D2F87 violet peaks) with a Newsreader display promise
 * and one dominant CTA. The top padding reserves room for the landing header
 * and the bottom leaves space for the universal footer (both to follow).
 */
export default function HomePage() {
  return (
    <main className="min-h-screen bg-canvas text-foreground">
      <section className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden px-6 pt-24 pb-20">
        <WaveGridBackground
          colorBase="#141414"
          colorHigh="#4D2F87"
          gridSize={36}
          waveAmplitude={0.55}
          autoAnimate
          vignette
        >
          <div className="mx-auto flex max-w-[720px] flex-col items-center text-center">
            <p className="mb-6 text-xs font-medium uppercase tracking-[0.35em] text-muted-foreground">
              Aroma — Digital Catalogue Platform
            </p>
            <h1 className="font-display text-6xl leading-[1.05] tracking-tight text-foreground sm:text-7xl md:text-8xl">
              Catalogues that
              <span className="block">read like a store.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-secondary sm:text-lg">
              A multi-tenant platform connecting merchant acquisition, sales
              attribution, catalogue publishing, and subscription management —
              so every product is found, sold, and remembered.
            </p>
            <div className="pointer-events-auto mt-10 flex items-center gap-4">
              <Link href="/signup">
                <Button className="h-12 px-8 text-base">Create a store</Button>
              </Link>
              <Link
                href="/login"
                className="text-sm font-medium text-secondary underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Sign in
              </Link>
            </div>
          </div>
        </WaveGridBackground>
      </section>
    </main>
  );
}
