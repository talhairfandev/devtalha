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
   * Max vertical travel, as a percentage of the frame height, in each direction
   * (the media moves from -amount% to +amount% as the frame crosses the viewport).
   * Reduced by 40% on mobile.
   */
  amount?: number;
  /**
   * Explicit travel range in percent instead of the symmetric `amount`,
   * e.g. [12, 0] for media pinned to an edge that must never reveal a gap.
   * Disables the automatic overscale.
   */
  range?: [number, number];
  /** Clip to the frame. Turn off when an ancestor already clips (e.g. a card). */
  clip?: boolean;
  className?: string;
};

/**
 * Scroll-linked parallax layer for images and videos.
 *
 * Fills its nearest positioned ancestor (`absolute inset-0`), so it drops in
 * around a `fill` image or an absolutely positioned video. The inner layer is
 * scaled just enough to cover its own travel, so edges never show.
 *
 * Driven by GSAP ScrollTrigger (already synced with Lenis): trigger positions
 * are measured once on refresh, so scrolling costs one transform write per
 * frame and no layout reads. Disabled for prefers-reduced-motion.
 */
export default function ParallaxMedia({
  children,
  amount = 8,
  range,
  clip = true,
  className = "",
}: ParallaxMediaProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [rangeFrom, rangeTo] = range ?? [];

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const layer = layerRef.current;
    if (!frame || !layer) return;

    // gsap.matchMedia only runs the callback when at least one condition matches,
    // so `mobile` and `desktop` together cover every viewport.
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

        const hasRange = rangeFrom !== undefined && rangeTo !== undefined;
        const travel = mobile ? amount * 0.6 : amount;
        const from = hasRange ? rangeFrom : -travel;
        const to = hasRange ? rangeTo : travel;
        // Moving ±travel% exposes travel% at each edge; a centred scale of
        // 1 + 2·travel/100 covers it (+1% hides sub-pixel seams).
        const scale = hasRange ? 1 : 1 + (2 * travel) / 100 + 0.01;

        gsap.fromTo(
          layer,
          { yPercent: from, scale },
          {
            yPercent: to,
            scale,
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      }
    );

    return () => mm.revert();
  }, [amount, rangeFrom, rangeTo]);

  return (
    <div
      ref={frameRef}
      data-parallax={range ? "range" : "cover"}
      className={`absolute inset-0 ${clip ? "overflow-hidden" : ""} ${className}`}
    >
      <div ref={layerRef} className="absolute inset-0 will-change-transform">
        {children}
      </div>
    </div>
  );
}
