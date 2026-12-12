"use client";

import React, { useLayoutEffect, useRef } from 'react';
import Image from 'next/image';
import { motion, useInView, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import type { ProcessMetaSection, ProcessStepItem } from "@/types/content";
import { useIsMobile } from "@/hooks/useIsMobile";
import { BASE_REVEAL, PREMIUM_EASE, REVEAL_VIEWPORT } from "@/lib/motion";
import { RollText } from "./ui/RollText";
import gsap from "gsap";

/**
 * One-time entrance for a card's artwork. The card clips its contents,
 * so the art starts fully outside the frame and travels to its resting place:
 * from below on tablet/desktop (staggered across the row by `index`), from the
 * right on phones (one card per row). Plays once per page view; static for
 * reduced-motion users. Transform-only.
 */
function ArtReveal({ index, children }: { index: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    // Observe the static container, not the moving layer.
    const trigger = el?.parentElement;
    if (!el || !trigger) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        phone: "(max-width: 639px)",
        wider: "(min-width: 640px)",
        reduceMotion: "(prefers-reduced-motion: reduce)",
      },
      (ctx) => {
        const { phone, reduceMotion } = ctx.conditions as { phone: boolean; reduceMotion: boolean };
        if (reduceMotion) return;

        // Hidden start state, then play once when the art area is clearly inside
        // the viewport (not at its edge), after a short pause, on a soft ease-out.
        const from = phone ? { xPercent: 105, rotate: 8 } : { yPercent: 105 };
        const to = phone
          ? { xPercent: 0, rotate: 0, duration: 1.3, delay: 0.15, ease: "expo.out" }
          : // Same row: stagger by column for a left-to-right wave.
            { yPercent: 0, duration: 1.4, delay: 0.15 + (index % 4) * 0.12, ease: "expo.out" };
        gsap.set(el, from);

        // IntersectionObserver checks live layout when it fires, so it stays correct
        // when sections above change height or the visitor jumps here via #process.
        const observer = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            observer.disconnect();
            gsap.to(el, to);
          },
          { rootMargin: phone ? "0px 0px -20% 0px" : "0px 0px -15% 0px" }
        );
        observer.observe(trigger);

        return () => observer.disconnect();
      }
    );
    return () => mm.revert();
  }, [index]);

  return (
    <div ref={ref} className="absolute inset-0 will-change-transform">
      {children}
    </div>
  );
}

const PROCESS_ARTWORKS = [
  "/process/step-1.png",
  "/process/step-2.png",
  "/process/step-3.png",
  "/process/step-4.png",
] as const;

// Shadow colour for each card, taken from its artwork (RGB, alpha set per theme).
const PROCESS_GLOWS = [
  "236 72 120", // pink
  "249 115 22", // orange
  "34 197 94", // green
  "124 92 246", // violet
] as const;

function formatStepBadge(rawNumber: string, fallbackIndex: number): string {
  const digits = rawNumber.replace(/\D/g, "");
  return (digits || String(fallbackIndex + 1)).padStart(2, "0");
}

// Card animation variants
const cardVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.1,
      duration: BASE_REVEAL.duration,
      ease: PREMIUM_EASE,
    },
  }),
};

export default function Process({ data, meta }: { data?: ProcessStepItem[] | null; meta?: ProcessMetaSection | null }) {
  const prefersReducedMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const allowHover = !prefersReducedMotion && !isMobile;
  const label = meta?.label?.trim() || '[ OUR PROCESS ]';
  const steps = data && data.length > 0
    ? data.map((s) => ({
      id: s.id,
      number: s.number,
      title: s.title,
      description: s.description,
    }))
    : [];

  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, REVEAL_VIEWPORT);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const backgroundX = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? ["0%", "0%"] : isMobile ? ["-10%", "10%"] : ["-20%", "20%"]
  );

  return (
    <section
      id="process"
      className="dark:section-dark bg-background text-foreground pt-12 md:pt-16 pb-24 md:pb-32 relative overflow-hidden section-shell"
      ref={sectionRef}
    >
      {/* Animated background ambient glow */}
      <motion.div
        className="absolute top-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-zinc-900/[0.03] dark:bg-white/[0.02] blur-3xl pointer-events-none"
        style={{ x: backgroundX }}
      />

      <div className="container mx-auto px-1 sm:px-6 md:px-8 max-w-7xl relative z-10">
        <motion.div
          className="mb-10 md:mb-12"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={BASE_REVEAL}
        >
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-foreground block">
            {label}
          </span>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-4"
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ ...BASE_REVEAL, delay: 0.12 }}
        >
          {steps.map((step, idx) => {
            const artSrc = PROCESS_ARTWORKS[idx % PROCESS_ARTWORKS.length];
            const badgeNumber = formatStepBadge(step.number, idx);
            const stepTotal = String(steps.length).padStart(2, "0");

            return (
              <motion.article
                key={step.id}
                custom={idx}
                variants={cardVariants}
                initial="hidden"
                animate={isInView ? "visible" : "hidden"}
                whileTap={{ scale: 0.985 }}
                style={{ "--card-glow": PROCESS_GLOWS[idx % PROCESS_GLOWS.length] } as React.CSSProperties}
                className={`group/card relative h-full cursor-default ${allowHover ? "transition-transform duration-500 hover:-translate-y-1" : ""}`}
              >
                {/* Touch screens cannot hover, so the glow is always at full strength there.
                    Coloured glow behind the lower-right corner, where the artwork meets
                    the card edge. Sits outside the card so the card's clipping does not
                    cut it off. */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-3 -right-3 h-[55%] w-[75%] rounded-[40%] blur-2xl origin-bottom-right opacity-45 dark:opacity-60 [@media(hover:none)]:opacity-100 dark:[@media(hover:none)]:opacity-100 ${allowHover ? "transition-[opacity,transform] duration-500 ease-out group-hover/card:opacity-100 dark:group-hover/card:opacity-100 group-hover/card:scale-110" : ""}`}
                  style={{ background: "radial-gradient(ellipse at 100% 100%, rgb(var(--card-glow) / 0.75), transparent 70%)" }}
                />

                <div
                  className={`relative flex h-full flex-col justify-between overflow-hidden rounded-xl md:rounded-2xl min-h-[440px] sm:min-h-[500px] lg:min-h-[540px] border border-zinc-900/[0.07] dark:border-white/[0.07] bg-zinc-200/75 dark:bg-[#0c0c0e] shadow-[0_16px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] ${allowHover
                    ? "transition-colors duration-500 group-hover/card:bg-zinc-200/90 group-hover/card:border-zinc-900/15 dark:group-hover/card:border-white/[0.16]"
                    : ""
                    }`}
                >
                {/* Upper Content Block */}
                <div className="relative z-10 p-6 sm:p-7 flex flex-col">
                  {/* Top Row: Step Title + Step Number */}
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[15px] sm:text-base font-medium leading-snug text-zinc-600 dark:text-white/70 tracking-tight">
                      <RollText>{step.title}</RollText>
                    </h3>
                    <span className="shrink-0 inline-flex items-baseline gap-1 rounded-full border border-zinc-900/10 dark:border-white/[0.12] px-2.5 py-1 font-mono text-[11px] sm:text-xs font-medium tracking-[0.12em] tabular-nums text-zinc-900 dark:text-white">
                      <span className="sr-only">Step </span>
                      {badgeNumber}
                      <span className="text-zinc-500 dark:text-white/40">
                        <span aria-hidden="true">/</span>
                        <span className="sr-only"> of </span>
                        {stepTotal}
                      </span>
                    </span>
                  </div>

                  {/* Description Statement */}
                  <p className="mt-5 sm:mt-6 text-[1.2rem] sm:text-[1.3rem] lg:text-[1.1rem] xl:text-[1.4rem] font-medium leading-[1.25] tracking-tight text-zinc-900 dark:text-white">
                    {step.description}
                  </p>
                </div>

                {/* Bottom 3D Abstract Art Sculpture */}
                <div className="pointer-events-none relative z-10 mt-auto w-full h-[250px] sm:h-[280px] lg:h-[290px] xl:h-[310px]">
                  {/* Enters from outside the frame as the card scrolls in; the card clips the overflow. */}
                  <ArtReveal index={idx}>
                    <Image
                      src={artSrc}
                      alt={`${step.title} 3D abstract illustration`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      quality={90}
                      className={`object-contain object-bottom origin-bottom scale-[1.32] select-none ${allowHover
                        ? "transition-transform duration-700 ease-out group-hover/card:scale-[1.38]"
                        : ""
                        }`}
                    />
                  </ArtReveal>
                </div>
                </div>
              </motion.article>
            );
          })}

          {steps.length === 0 ? (
            <div className="col-span-full rounded-xl border border-zinc-200 dark:border-white/15 p-8 text-sm text-muted-foreground">
              No process steps added yet.
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  );
}
