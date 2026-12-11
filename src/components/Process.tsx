"use client";

import React, { useRef } from 'react';
import Image from 'next/image';
import { motion, useInView, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import type { ProcessMetaSection, ProcessStepItem } from "@/types/content";
import { useIsMobile } from "@/hooks/useIsMobile";
import { BASE_REVEAL, PREMIUM_EASE, REVEAL_VIEWPORT } from "@/lib/motion";
import { RollText } from "./ui/RollText";
import ParallaxMedia from "@/components/ui/ParallaxMedia";

const PROCESS_ARTWORKS = [
  "/process/step-1.png",
  "/process/step-2.png",
  "/process/step-3.png",
  "/process/step-4.png",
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

      <div className="container mx-auto px-6 md:px-8 max-w-7xl relative z-10">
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
                className={`group/card relative flex flex-col justify-between overflow-hidden rounded-xl md:rounded-2xl min-h-[440px] sm:min-h-[500px] lg:min-h-[540px] border border-zinc-900/[0.07] dark:border-white/[0.07] bg-zinc-200/75 dark:bg-[#0c0c0e] shadow-[0_16px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] cursor-default ${allowHover
                  ? "transition-all duration-500 hover:-translate-y-1 hover:bg-zinc-200/90 hover:border-zinc-900/15 dark:hover:bg-[#0c0c0e] dark:hover:border-white/[0.16]"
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
                  {/* Rises into place as the card scrolls up; the card clips the overflow. */}
                  <ParallaxMedia range={[12, 0]} clip={false}>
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
                  </ParallaxMedia>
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
