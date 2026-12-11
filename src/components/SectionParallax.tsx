"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type SectionParallaxProps = {
  children: ReactNode;
  strength?: number;
  zIndex?: number;
  className?: string;
};

/**
 * Wraps a homepage section and drifts its content vertically by ±`strength`px
 * as it crosses the viewport.
 *
 * Driven by GSAP ScrollTrigger (synced with Lenis), which measures trigger
 * positions once on refresh instead of re-reading layout on every scroll frame.
 * `strength={0}` renders a plain section with no scroll work at all (required
 * for sections that pin, e.g. Works, since a transformed ancestor breaks pinning).
 */
export function SectionParallax({ children, strength = 100, zIndex, className }: SectionParallaxProps) {
  const style = zIndex === undefined ? undefined : { zIndex };

  if (strength === 0) {
    return (
      <section className={`relative w-full ${className ?? ""}`} style={style}>
        {children}
      </section>
    );
  }

  return (
    <AnimatedSection strength={strength} style={style} className={className}>
      {children}
    </AnimatedSection>
  );
}

function AnimatedSection({
  children,
  strength,
  style,
  className,
}: {
  children: ReactNode;
  strength: number;
  style?: { zIndex: number };
  className?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const inner = innerRef.current;
    if (!section || !inner) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        inner,
        { y: -strength },
        {
          y: strength,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    });

    return () => mm.revert();
  }, [strength]);

  return (
    <section ref={sectionRef} className={`relative w-full overflow-hidden ${className ?? ""}`} style={style}>
      <div ref={innerRef} className="relative w-full motion-safe:will-change-transform">
        {children}
      </div>
    </section>
  );
}
