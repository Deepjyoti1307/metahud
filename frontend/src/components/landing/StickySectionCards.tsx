"use client";

import React, { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

interface StickySectionCardsProps {
  children: React.ReactNode[];
  className?: string;
  containerClassName?: string;
}

const SECTION_TABS = [
  { id: "about", step: "01", label: "About" },
  { id: "features", step: "02", label: "Features" },
  { id: "pricing", step: "03", label: "Pricing" },
];

export function StickySectionCards({
  children,
  className,
  containerClassName,
}: StickySectionCardsProps) {
  const container = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  useGSAP(
    () => {
      gsap.registerPlugin(ScrollTrigger);

      const cardElements = cardRefs.current.filter(Boolean) as HTMLDivElement[];
      const totalCards = cardElements.length;

      if (totalCards === 0) return;

      // Set initial positions: first card active, rest placed offscreen below
      gsap.set(cardElements[0], { y: "0%", scale: 1, opacity: 1, zIndex: 10 });
      for (let i = 1; i < totalCards; i++) {
        gsap.set(cardElements[i], {
          y: "100%",
          scale: 0.95,
          opacity: 0,
          zIndex: 10 + i,
        });
      }

      const scrollTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: container.current,
          start: "top 80px",
          end: `+=${window.innerHeight * (totalCards - 1) * 0.85}`,
          pin: true,
          scrub: 0.6,
          pinSpacing: true,
          onUpdate: (self) => {
            const progress = self.progress;
            const index = Math.min(
              Math.floor(progress * totalCards),
              totalCards - 1,
            );
            setActiveTab(index);
          },
        },
      });

      triggerRef.current = scrollTimeline.scrollTrigger ?? null;

      // Card flip / stacking transitions
      for (let i = 0; i < totalCards - 1; i++) {
        const currentCard = cardElements[i];
        const nextCard = cardElements[i + 1];
        const position = i;

        if (!currentCard || !nextCard) continue;

        // Current card scales down slightly and dims
        scrollTimeline.to(
          currentCard,
          {
            scale: 0.94,
            y: "-4%",
            opacity: 0.2,
            duration: 1,
            ease: "power2.inOut",
          },
          position,
        );

        // Next card slides in to replace it
        scrollTimeline.to(
          nextCard,
          {
            y: "0%",
            scale: 1,
            opacity: 1,
            duration: 1,
            ease: "power2.inOut",
          },
          position,
        );
      }

      const resizeObserver = new ResizeObserver(() => {
        ScrollTrigger.refresh();
      });

      if (container.current) {
        resizeObserver.observe(container.current);
      }

      return () => {
        resizeObserver.disconnect();
        scrollTimeline.kill();
        ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      };
    },
    { scope: container },
  );

  const scrollToTab = (index: number) => {
    if (!triggerRef.current) return;
    const totalCards = children.length;
    if (totalCards <= 1) return;

    const targetProgress = index / (totalCards - 1);
    const scrollPos =
      triggerRef.current.start +
      targetProgress * (triggerRef.current.end - triggerRef.current.start);

    window.scrollTo({
      top: scrollPos + 2,
      behavior: "smooth",
    });
  };

  return (
    <div className={cn("relative w-full", className)} ref={container}>
      <div className="relative flex min-h-[580px] max-h-[82vh] h-[640px] w-full flex-col items-center justify-center px-4 md:px-8">
        {/* Floating pill navigation across cards */}
        <div className="mb-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-950/80 p-1 backdrop-blur-md shadow-lg">
          {SECTION_TABS.map((tab, idx) => (
            <button
              key={tab.id}
              onClick={() => scrollToTab(idx)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-mono transition-all",
                activeTab === idx
                  ? "bg-purple-600/80 text-white shadow-[0_0_12px_rgba(168,85,247,0.4)]"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5",
              )}
            >
              <span className="opacity-60">{tab.step}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* The Card Deck */}
        <div
          className={cn(
            "relative h-full w-full max-w-[1140px] overflow-hidden",
            containerClassName,
          )}
        >
          {children.map((child, i) => (
            <div
              key={i}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute inset-0 h-full w-full overflow-hidden rounded-3xl border border-white/10 bg-[#101015]/95 p-6 md:p-8 lg:p-9 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
            >
              {child}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
