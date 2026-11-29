"use client";

import React, { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLenis } from "lenis/react";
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

  // Synchronize Lenis smooth scroll ticker directly with GSAP ScrollTrigger
  useLenis(() => {
    ScrollTrigger.update();
  });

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
          start: "top 72px",
          end: `+=${window.innerHeight * (totalCards - 1) * 0.9}`,
          pin: true,
          scrub: 1.2, // 50% smoother damped inertial scrub (up from 0.6)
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

      // Smooth Apple-style card stacking transitions
      for (let i = 0; i < totalCards - 1; i++) {
        const currentCard = cardElements[i];
        const nextCard = cardElements[i + 1];
        const position = i;

        if (!currentCard || !nextCard) continue;

        // Current card shrinks slightly, blurs, and dims into background
        scrollTimeline.to(
          currentCard,
          {
            scale: 0.93,
            y: "-5%",
            opacity: 0.15,
            duration: 1.2,
            ease: "power2.inOut",
          },
          position,
        );

        // Next card smoothly glides up into place
        scrollTimeline.to(
          nextCard,
          {
            y: "0%",
            scale: 1,
            opacity: 1,
            duration: 1.2,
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
      top: scrollPos + 4,
      behavior: "smooth",
    });
  };

  return (
    <div className={cn("relative w-full", className)} ref={container}>
      <div className="relative flex min-h-[600px] max-h-[84vh] h-[660px] w-full flex-col items-center justify-center px-4 md:px-8">
        {/* Apple-style Frosted Pill Switcher */}
        <div className="mb-4 flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] p-1.5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          {SECTION_TABS.map((tab, idx) => (
            <button
              key={tab.id}
              onClick={() => scrollToTab(idx)}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-mono tracking-wide transition-all duration-300",
                activeTab === idx
                  ? "border border-white/20 bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_16px_rgba(168,85,247,0.3)]"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.06]",
              )}
            >
              <span className="opacity-50 text-[10px]">{tab.step}</span>
              <span className="font-sans font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* The Apple-Design Glassmorphic Card Deck */}
        <div
          className={cn(
            "relative h-full w-full max-w-[1160px] overflow-hidden",
            containerClassName,
          )}
        >
          {children.map((child, i) => (
            <div
              key={i}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute inset-0 h-full w-full overflow-hidden rounded-[2.5rem] border border-white/[0.14] bg-[#0c0c11]/80 p-7 sm:p-9 md:p-10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_40px_100px_-20px_rgba(0,0,0,0.95)] backdrop-blur-3xl"
            >
              {/* Subtle top specular reflection */}
              <div
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none"
                aria-hidden="true"
              />
              {/* Subtle ambient glass glow */}
              <div
                className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-purple-500/10 blur-[90px] pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative z-10 h-full flex flex-col justify-between">
                {child}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
