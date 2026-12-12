"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MediaRenderer from "@/components/ui/MediaRenderer";
import type { SupasectionSection } from "@/types/content";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// Start frame per breakpoint, as clip-path insets of the full viewport.
// Phone: tall portrait card under the heading. Desktop: ~4:3 card.
// Must match the Tailwind classes on the frame so the SSR paint is identical.
const FRAME_START = {
  mobile: "inset(40% 12% 9% 12% round 24px)",
  desktop: "inset(45% 31% 7% 31% round 28px)",
};
const FRAME_END = "inset(0% 0% 0% 0% round 0px)";

/**
 * Expanding frame: the heading sits above a small media card; as the visitor
 * scrolls, the card opens to fill the screen. The media is always rendered at
 * full-viewport size and only revealed by clip-path, so it never upscales or
 * blurs while it grows. Driven by GSAP ScrollTrigger (synced with Lenis).
 */
export default function Supasection({ data }: { data?: SupasectionSection | null }) {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);

  const label = data?.label?.trim() ?? "";
  const heading = data?.heading?.trim() ?? "";
  const description = data?.description?.trim() ?? "";
  const imageUrl = data?.image_url?.trim() ?? "";

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    if (!section || !frame) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        mobile: "(max-width: 767px)",
        desktop: "(min-width: 768px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (ctx) => {
        const { mobile, reduceMotion } = ctx.conditions as { mobile: boolean; reduceMotion: boolean };
        if (reduceMotion) return;

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.8 },
        });

        // 0 -> 0.12 hold as a card, 0.12 -> 0.72 open, then hold full-bleed.
        tl.fromTo(
          frame,
          { clipPath: mobile ? FRAME_START.mobile : FRAME_START.desktop },
          { clipPath: FRAME_END, duration: 0.6, ease: "power2.inOut" },
          0.12
        );
        if (mediaRef.current) {
          tl.fromTo(mediaRef.current, { scale: 1.2 }, { scale: 1, duration: 0.6, ease: "power2.inOut" }, 0.12);
        }
        if (headerRef.current) {
          tl.to(headerRef.current, { autoAlpha: 0, yPercent: -25, duration: 0.3, ease: "power1.in" }, 0.12);
        }
        if (captionRef.current) {
          tl.fromTo(captionRef.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.74);
        }
        tl.to({}, { duration: 0.12 }, 0.88);
      }
    );

    return () => mm.revert();
  }, []);

  if (!label && !heading && !description && !imageUrl) return null;

  return (
    <section
      ref={sectionRef}
      aria-label={heading || label || undefined}
      className="relative w-full h-[260vh] md:h-[300vh] motion-reduce:h-auto bg-background text-foreground transition-colors duration-500"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Heading block (fades up as the frame opens) */}
        {(label || heading || description) ? (
          <div
            ref={headerRef}
            className="absolute inset-x-0 top-[12svh] md:top-[13svh] z-10 flex flex-col items-center gap-3 md:gap-5 px-6 text-center pointer-events-none"
          >
            {label ? (
              <span className="text-[11px] md:text-xs font-bold tracking-[0.25em] uppercase text-muted-foreground">
                {label}
              </span>
            ) : null}
            {heading ? (
              <h2 className="font-sans text-5xl sm:text-6xl md:text-8xl font-medium tracking-tighter leading-[0.95] whitespace-pre-line">
                {heading}
              </h2>
            ) : null}
            {description ? (
              <p className="font-sans max-w-md md:max-w-xl text-sm md:text-lg text-muted-foreground font-medium line-clamp-3 md:line-clamp-2">
                {description}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Media frame (full viewport, revealed by clip-path) */}
        {imageUrl ? (
          <div
            ref={frameRef}
            className="absolute inset-0 z-20 overflow-hidden bg-muted will-change-[clip-path] [clip-path:inset(40%_12%_9%_12%_round_24px)] md:[clip-path:inset(45%_31%_7%_31%_round_28px)]"
          >
            <div ref={mediaRef} className="absolute inset-0 will-change-transform">
              <MediaRenderer
                src={imageUrl}
                alt={heading ? `${heading} showcase` : "Showcase"}
                fill
                className="object-cover"
                videoClassName="absolute inset-0 h-full w-full object-cover"
                sizes="100vw"
                quality={85}
              />
            </div>

            {/* Caption, shown once the frame is full-bleed */}
            {(label || heading) ? (
              <div
                ref={captionRef}
                className="invisible absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/60 via-black/20 to-transparent px-5 pb-6 pt-24 md:px-10 md:pb-10 text-white motion-reduce:hidden"
              >
                {heading ? (
                  <span className="font-sans text-2xl md:text-4xl font-medium tracking-tight">{heading}</span>
                ) : <span />}
                {label ? (
                  <span className="text-[10px] md:text-xs font-bold tracking-[0.25em] uppercase text-white/80">
                    {label}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
