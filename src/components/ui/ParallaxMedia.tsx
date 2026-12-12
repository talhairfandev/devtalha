"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type ParallaxMediaProps = {
  children: ReactNode;
  /**
   * How far the media travels in each direction, as a percentage of the inner
   * layer's height (-strength% -> +strength% as the frame crosses the viewport).
   * Reduced by 40% on mobile. Keep at or below ~15 so the overhang always covers it.
   */
  strength?: number;
  /**
   * One-directional travel in percent instead of the symmetric `strength`,
   * e.g. [12, 0] for media pinned to an edge that must never reveal a gap.
   * No overhang is added in this mode.
   */
  range?: [number, number];
  /** Clip to the frame. Turn off when an ancestor already clips (e.g. a card). */
  clip?: boolean;
  className?: string;
};

/**
 * Parallax layer for images and videos: the media drifts against the scroll
 * inside its frame (fills the nearest positioned parent).
 *
 * The inner layer is rendered taller than the frame (overhang = 1.5 x strength
 * top and bottom) rather than scaled up, so no edge ever shows and the media is
 * never enlarged. Driven by GSAP ScrollTrigger, which is synced with Lenis and
 * measures positions only on refresh, so scrolling costs one transform write
 * per frame and no layout reads. Static for visitors who prefer reduced motion;
 * that check runs in an effect, so the server HTML and first client render match.
 */
export default function ParallaxMedia({
  children,
  strength = 10,
  range,
  clip = true,
  className = "",
}: ParallaxMediaProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [rangeFrom, rangeTo] = range ?? [];
  const hasRange = rangeFrom !== undefined && rangeTo !== undefined;
  const overhang = hasRange ? 0 : Math.ceil(strength * 1.5);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const layer = layerRef.current;
    if (!frame || !layer) return;

    // gsap.matchMedia runs the callback only when a condition matches, so
    // `mobile` and `desktop` together cover every viewport.
    const mm = gsap.matchMedia();
    mm.add(
      {
        mobile: "(max-width: 768px)",
        desktop: "(min-width: 769px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (ctx) => {
        const { mobile, reduceMotion } = ctx.conditions as { mobile: boolean; reduceMotion: boolean };
        if (reduceMotion) return;

        const travel = mobile ? strength * 0.6 : strength;
        const from = hasRange ? rangeFrom : -travel;
        const to = hasRange ? rangeTo : travel;

        gsap.fromTo(
          layer,
          { yPercent: from },
          {
            yPercent: to,
            ease: "none",
            scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      }
    );

    return () => mm.revert();
  }, [strength, hasRange, rangeFrom, rangeTo]);

  return (
    <div
      ref={frameRef}
      data-parallax={hasRange ? "range" : "cover"}
      className={`absolute inset-0 ${clip ? "overflow-hidden" : ""} ${className}`}
    >
      <div
        ref={layerRef}
        className="absolute inset-x-0 will-change-transform"
        style={{ top: `-${overhang}%`, bottom: `-${overhang}%` }}
      >
        {children}
      </div>
    </div>
  );
}
