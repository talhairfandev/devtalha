"use client";

import { Star } from 'lucide-react';
import Image from 'next/image';
import MediaRenderer from '@/components/ui/MediaRenderer';
import ParallaxMedia from "@/components/ui/ParallaxMedia";
import { useRef, useEffect } from 'react';
import { useInView } from 'framer-motion';
import type { WhyChooseUsSection } from '@/types/content';
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function WhyChooseUs({ data }: { data: WhyChooseUsSection }) {
  const containerRef = useRef<HTMLElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-35% 0px" });

  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const card3Ref = useRef<HTMLDivElement>(null);
  const card4Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Desktop layout (4 columns) - Left two shift left, right two shift right
      mm.add("(min-width: 1024px)", () => {
        gsap.set([card1Ref.current, card2Ref.current], { x: -280, opacity: 0 });
        gsap.set([card3Ref.current, card4Ref.current], { x: 280, opacity: 0 });

        gsap.to([card1Ref.current, card2Ref.current, card3Ref.current, card4Ref.current], {
          x: 0,
          opacity: 1,
          duration: 1.4,
          ease: "power4.out",
          stagger: {
            amount: 0.3,
            from: "edges"
          },
          scrollTrigger: {
            trigger: container,
            start: "top 55%",
            toggleActions: "play none none reverse",
          }
        });
      });

      // Tablet layout (2 columns) - Columns shift outwards (left column left, right column right)
      mm.add("(min-width: 640px) and (max-width: 1023px)", () => {
        gsap.set([card1Ref.current, card3Ref.current], { x: -160, opacity: 0 });
        gsap.set([card2Ref.current, card4Ref.current], { x: 160, opacity: 0 });

        gsap.to([card1Ref.current, card2Ref.current, card3Ref.current, card4Ref.current], {
          x: 0,
          opacity: 1,
          duration: 1.2,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: {
            trigger: container,
            start: "top 55%",
            toggleActions: "play none none reverse",
          }
        });
      });

      // Mobile layout (1 column) - Alternating side slide-in
      mm.add("(max-width: 639px)", () => {
        gsap.set([card1Ref.current, card3Ref.current], { x: -60, opacity: 0 });
        gsap.set([card2Ref.current, card4Ref.current], { x: 60, opacity: 0 });

        gsap.to([card1Ref.current, card2Ref.current, card3Ref.current, card4Ref.current], {
          x: 0,
          opacity: 1,
          duration: 1.0,
          ease: "power3.out",
          stagger: 0.15,
          scrollTrigger: {
            trigger: container,
            start: "top 55%",
            toggleActions: "play none none reverse",
          }
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // Chart data to mimic the upward trending bar chart
  const chartBars = [
    12, 16, 20, 24, 28,
    20, 26, 32, 38, 44,
    36, 46, 54, 62, 70,
    60, 72, 80, 88, 96,
    85, 90, 95, 98, 100
  ];

  return (
    <section 
      ref={containerRef}
      className={`bg-background text-foreground font-sans transition-colors duration-500 selection:bg-foreground selection:text-background overflow-hidden ${isInView ? 'is-visible' : ''}`} 
      id="why-choose-us"
    >
      <div className="container mx-auto px-6 md:px-8 max-w-7xl py-16 sm:py-24 lg:py-32">

        {/* Header Section */}
        <div className="flex flex-col md:flex-row gap-6 md:gap-12 mb-12 sm:mb-16 lg:mb-20">
          <div className="md:w-1/4 lg:w-[20%] shrink-0 pt-3">
            <span className="reveal-up text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-muted-foreground block">
              {data.label}
            </span>
          </div>
          <div className="md:w-3/4 lg:w-[80%]">
            <h2 className="reveal-up text-[1.5rem] sm:text-4xl md:text-4xl lg:text-[5.5rem] font-medium tracking-tight leading-[1.0] sm:leading-[0.9] lg:leading-[0.82] text-foreground max-w-[50rem] whitespace-pre-line" style={{ animationDelay: '0.1s' }}>
              {data.heading}
            </h2>
          </div>
        </div>

        {/* Cards Grid Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">

          {/* Card 1: Main Image / Brand */}
          <div 
            ref={card1Ref}
            className="relative group min-h-[400px] sm:min-h-[450px] lg:min-h-[480px] bg-[#1a1a1a] overflow-hidden flex flex-col justify-between p-6 sm:p-8 rounded-2xl opacity-0"
          >
            {/* Background Image */}
            <ParallaxMedia>
              <MediaRenderer
                src={data.studio_image_url}
                alt="Studio Portrait"
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="absolute inset-0 w-full h-full object-cover grayscale contrast-125 opacity-80"
                videoClassName="absolute inset-0 w-full h-full object-cover grayscale contrast-125 opacity-80"
                quality={80}
              />
            </ParallaxMedia>
            {/* Dark Gradient Overlay for text legibility */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />

            {/* Top Content */}
            <div className="relative z-10 flex justify-between items-start w-full text-white">
              <span className="font-semibold text-xl sm:text-2xl tracking-tight">{data.studio_name}</span>
              {/* Small decorative square */}
              <div className="w-5 h-5 bg-white/20 backdrop-blur-sm border border-white/30" />
            </div>

            {/* Bottom Content */}
            <div className="relative z-10 w-full text-right text-white">
              <span className="text-sm sm:text-base font-medium">{data.studio_since}</span>
            </div>
          </div>

          {/* Card 2: Testimonial */}
          <div 
            ref={card2Ref}
            className="border border-zinc-200 dark:border-zinc-800 bg-card p-6 sm:p-8 min-h-[400px] sm:min-h-[450px] lg:min-h-[480px] flex flex-col justify-between rounded-2xl transition-colors duration-500 opacity-0"
          >
            <div className="flex flex-col xl:flex-row xl:items-center gap-4 mb-8">
              {/* Avatars */}
              <div className="flex -space-x-3 shrink-0">
                <Image src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop" alt="User 1" width={44} height={44} sizes="44px" quality={80} className="w-11 h-11 rounded-full border-2 border-card object-cover shadow-sm" />
                <Image src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop" alt="User 2" width={44} height={44} sizes="44px" quality={80} className="w-11 h-11 rounded-full border-2 border-card object-cover shadow-sm" />
                <Image src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop" alt="User 3" width={44} height={44} sizes="44px" quality={80} className="w-11 h-11 rounded-full border-2 border-card object-cover shadow-sm" />
                <Image src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop" alt="User 4" width={44} height={44} sizes="44px" quality={80} className="w-11 h-11 rounded-full border-2 border-card object-cover shadow-sm" />
              </div>
 
              {/* Rating */}
              <div className="flex flex-col justify-center">
                <div className="flex gap-1 mb-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-foreground text-foreground" />
                  ))}
                </div>
                <span className="text-sm font-medium text-foreground">Trusted by Founders</span>
              </div>
            </div>
 
            <p className="text-foreground/85 text-xs sm:text-sm md:text-base leading-relaxed font-medium">
              {data.testimonial_text}
            </p>
          </div>

          {/* Card 3: Stats / Chart */}
          <div 
            ref={card3Ref}
            className="border border-zinc-200 dark:border-zinc-800 bg-muted p-6 sm:p-8 min-h-[400px] sm:min-h-[450px] lg:min-h-[480px] flex flex-col relative rounded-2xl transition-colors duration-500 opacity-0"
          >
            <div>
              <h3 className="text-3xl sm:text-4xl lg:text-3xl xl:text-4xl font-semibold tracking-tight text-foreground leading-none mb-3 break-words">
                {data.revenue_stat}
              </h3>
              <p className="text-xs sm:text-sm text-foreground/80 font-medium">
                {data.revenue_label}
              </p>
            </div>

            {/* Chart Area */}
            <div className="mt-auto pt-12 flex flex-col w-full">
              <div className="h-32 sm:h-40 w-full flex items-end justify-between border-b border-zinc-300 dark:border-zinc-800 pb-2">
                {chartBars.map((height, index) => (
                  <div
                    key={index}
                    style={{ height: `${height}%`, animationDelay: `${0.5 + index * 0.02}s` }}
                    className="w-[1px] sm:w-[2px] bg-foreground rounded-t-sm bar-initial bar-animate"
                  />
                ))}
              </div>

              {/* Chart Labels */}
              <div className="flex justify-between w-full text-[10px] sm:text-xs text-muted-foreground font-medium mt-3">
                <span>2021</span>
                <span>2022</span>
                <span>2023</span>
                <span>2024</span>
                <span>2025</span>
              </div>
            </div>
          </div>

          {/* Card 4: Info / Scale */}
          <div 
            ref={card4Ref}
            className="border border-zinc-200 dark:border-zinc-800 bg-card p-6 sm:p-8 min-h-[400px] sm:min-h-[450px] lg:min-h-[480px] flex flex-col relative overflow-hidden rounded-2xl transition-colors duration-500 opacity-0"
          >
            <div className="relative z-10">
              <h3 className="text-3xl sm:text-4xl lg:text-3xl xl:text-4xl font-semibold tracking-tight text-foreground leading-none mb-6 break-words">
                {data.scale_stat}
              </h3>
              <p className="text-foreground/85 text-xs sm:text-sm md:text-base leading-relaxed font-medium pr-2">
                {data.scale_description}
              </p>
            </div>

            {/* Decorative Abstract Arcs */}
            <div className="absolute -bottom-8 -right-8 w-48 h-48 opacity-80 text-foreground pointer-events-none">
              <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="0.75" className="w-full h-full">
                <path d="M 10 90 A 80 80 0 0 1 90 10" />
                <path d="M 30 110 A 90 90 0 0 1 110 30" />
                <path d="M -10 70 A 70 70 0 0 1 70 -10" />
              </svg>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
