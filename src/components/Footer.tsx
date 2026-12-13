"use client";

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import MediaRenderer from "@/components/ui/MediaRenderer";
import ParallaxMedia from "@/components/ui/ParallaxMedia";
import CurvedLoop from "@/components/ui/CurvedLoop";
import type { FooterSection } from "@/types/content";
import { isValidEmail } from "@/lib/security";

export default function Footer({ data }: { data?: FooterSection | null }) {
  const backgroundMode = data?.background_mode === "image" ? "image" : "solid";
  const textTheme = data?.text_theme === "dark" ? "dark" : "light";
  const newsletterHeading = data?.newsletter_heading?.trim() ?? '';
  const newsletterDescription = data?.newsletter_description?.trim() ?? '';
  const brandName = data?.brand_name?.trim() ?? '';
  const email = data?.email?.trim() ?? '';
  const footerBackgroundImage = data?.background_image_url?.trim() ?? '';
  const hasBackgroundImage = footerBackgroundImage.length > 0 && backgroundMode === "image";
  const isDarkTextTheme = hasBackgroundImage && textTheme === "dark";

  const headingClass = isDarkTextTheme ? "text-zinc-900" : "text-white";
  const bodyClass = isDarkTextTheme ? "text-zinc-700" : "text-zinc-400";
  const linkClass = isDarkTextTheme
    ? "text-zinc-800 text-[15px] font-medium hover:text-black transition-colors"
    : "text-zinc-300 text-[15px] font-medium hover:text-white transition-colors";
  const metaTitleClass = isDarkTextTheme ? "text-zinc-700" : "text-zinc-400";
  const legalClass = isDarkTextTheme
    ? "w-full flex justify-center items-center text-[11px] tracking-widest text-zinc-700 font-bold uppercase pt-8 border-t border-black/15 text-center"
    : "w-full flex justify-center items-center text-[11px] tracking-widest text-zinc-400 font-bold uppercase pt-8 border-t border-white/10 text-center";
  const inputClass = isDarkTextTheme
    ? "flex-grow bg-transparent text-zinc-900 rounded-none px-0 py-[18px] text-sm focus:outline-none transition-colors placeholder:text-zinc-600 font-medium"
    : "flex-grow bg-transparent text-white rounded-none px-0 py-[18px] text-sm focus:outline-none transition-colors placeholder:text-zinc-500 font-medium";
  const buttonClass = isDarkTextTheme
    ? "w-full sm:w-auto text-zinc-900 px-4 py-[18px] text-[11px] font-bold uppercase tracking-[0.2em] hover:text-zinc-700 transition-colors"
    : "w-full sm:w-auto text-white px-4 py-[18px] text-[11px] font-bold uppercase tracking-[0.2em] hover:text-white/60 transition-colors";

  // Sticky reveal (plain CSS sticky, no scroll handlers). When the footer is
  // taller than the screen (e.g. phones), pin it by its top edge instead so its
  // top part is never hidden: bottom = screen height - footer height.
  const footerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const update = () => {
      const offset = Math.min(0, window.innerHeight - footer.offsetHeight);
      footer.style.bottom = `${offset}px`;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(footer);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  // The sticky footer always sits at the bottom of the viewport behind the page,
  // so visibility checks on the footer itself always say "visible". Instead,
  // watch a marker at the end of the page content: the footer is uncovered once
  // that marker reaches the viewport (with one screen of head start).
  const revealMarkerRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  useEffect(() => {
    const marker = revealMarkerRef.current;
    if (!marker) return;
    const io = new IntersectionObserver(
      ([entry]) => setIsRevealed(entry.isIntersecting || entry.boundingClientRect.top < 0),
      { rootMargin: "0px 0px 100% 0px" }
    );
    io.observe(marker);
    return () => io.disconnect();
  }, []);

  const handleContactClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      if (window.location.pathname !== "/") {
        window.location.href = "/#contact";
      } else {
        if (window.location.hash !== "#contact") {
          window.history.pushState(null, "", "#contact");
        }
        window.dispatchEvent(new CustomEvent("open-contact-modal"));
      }
    }
  };

  return (
    <>
    <div ref={revealMarkerRef} aria-hidden="true" className="h-px -mb-px" />
    <footer ref={footerRef} className="w-full sticky bottom-0 -z-10 section-dark">
      <div className="relative w-full bg-[#000000] overflow-hidden pt-24 pb-12">
        {hasBackgroundImage ? (
          <>
            <ParallaxMedia strength={10}>
              <MediaRenderer
                src={footerBackgroundImage}
                alt="Footer background"
                fill
                priority={false}
                quality={80}
                sizes="100vw"
                className="object-cover"
                videoClassName="absolute inset-0 h-full w-full object-cover"
              />
            </ParallaxMedia>
            <div className={`absolute inset-0 ${isDarkTextTheme ? "bg-white/35" : "bg-black/45"}`} />
            <div className={`absolute inset-0 ${isDarkTextTheme ? "bg-gradient-to-b from-white/10 via-white/25 to-white/50" : "bg-gradient-to-b from-black/15 via-black/35 to-black/65"}`} />
          </>
        ) : null}

        <div className="relative z-10 container mx-auto px-6 md:px-8 max-w-7xl">

          <div className="flex flex-col lg:flex-row justify-between lg:items-start gap-16 lg:gap-0 mb-20 lg:mb-32 w-full mx-auto">

            {/* Newsletter (Left) */}
            <div className="w-full lg:max-w-[420px]">
              {newsletterHeading ? (
                <h2 className={`text-[36px] font-medium tracking-tight mb-4 ${headingClass}`}>{newsletterHeading}</h2>
              ) : null}
              {newsletterDescription ? (
                <p className={`text-[16px] leading-[1.6] mb-10 max-w-[340px] ${bodyClass}`}>
                  {newsletterDescription}
                </p>
              ) : null}

              <form
                className={`flex flex-col sm:flex-row gap-0 w-full border-b ${isDarkTextTheme ? "border-black/20" : "border-white/20"}`}
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  type="email"
                  placeholder="Enter your Email"
                  required
                  className={inputClass}
                />
                <button
                  type="submit"
                  className={buttonClass}
                >
                  Submit
                </button>
              </form>
            </div>

            {/* Links (Right) */}
            <div className="flex flex-wrap md:flex-nowrap gap-16 lg:gap-24 xl:gap-32">

              {/* Explore Links */}
              <div className="flex flex-col">
                <h3 className={`text-[11px] font-bold uppercase tracking-[0.2em] mb-8 ${metaTitleClass}`}>
                  Explore
                </h3>
                <ul className="flex flex-col gap-5">
                  <li><a href="/" className={linkClass}>Home</a></li>
                  <li><a href="/#work" className={linkClass}>Projects</a></li>
                  <li><a href="/#services" className={linkClass}>Services</a></li>
                  <li><a href="/#process" className={linkClass}>Process</a></li>
                  <li><a href="/#contact" onClick={handleContactClick} className={linkClass}>Contact</a></li>
                </ul>
              </div>

              {/* Social Links */}
              <div className="flex flex-col">
                <h3 className={`text-[11px] font-bold uppercase tracking-[0.2em] mb-8 ${metaTitleClass}`}>
                  Social
                </h3>
                <ul className="flex flex-col gap-5">
                  <li><a href="https://x.com/talhafrompak" target="_blank" rel="noopener noreferrer" className={linkClass}>Twitter / X</a></li>
                  <li><a href="https://www.instagram.com/talhairfandev" target="_blank" rel="noopener noreferrer" className={linkClass}>Instagram</a></li>
                  <li><a href="https://www.linkedin.com/in/talhairfandev/" target="_blank" rel="noopener noreferrer" className={linkClass}>LinkedIn</a></li>
                  <li><a href="https://github.com/talhairfandev" target="_blank" rel="noopener noreferrer" className={linkClass}>GitHub</a></li>
                </ul>
              </div>

              {/* Contact Links */}
              <div className="flex flex-col">
                <h3 className={`text-[11px] font-bold uppercase tracking-[0.2em] mb-8 ${metaTitleClass}`}>
                  Contact Us
                </h3>
                <div className="flex flex-col gap-5">
                  {email ? (
                    isValidEmail(email) ? (
                      <a href={`mailto:${email}`} className={linkClass}>{email}</a>
                    ) : (
                      <span className={linkClass}>{email}</span>
                    )
                  ) : null}
                  <span className={linkClass}>Available Worldwide</span>
                </div>
              </div>

            </div>
          </div>

          {/* Middle Section: Massive Typography */}
          {brandName ? (
            <div className="w-full overflow-hidden mb-12 md:mb-16 pb-4 md:pb-8 pt-2">
              <motion.div
                initial={{ y: "100%" }}
                whileInView={{ y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="w-full relative flex justify-between items-end select-none"
              >
                <div className={`text-[25vw] leading-[0.8] font-medium tracking-[-0.05em] m-0 p-0 ${headingClass}`}>
                  {brandName}
                </div>

                <div className="relative pb-[1.5vw] pr-[1vw]">
                  <span className={`text-[13vw] leading-[0.8] font-bold m-0 p-0 ${headingClass}`}>
                    &reg;
                  </span>
                </div>
              </motion.div>
            </div>
          ) : null}
        </div>

        {/* Full Bleed Curved Marquee Loop */}
        <div className="w-full relative z-10 my-4 md:my-8 overflow-hidden">
          <CurvedLoop
            marqueeText="✦ CREATIVE DIGITAL EXPERIENCES ✦ TALHA IRFAN ✦ DESIGN & DEVELOPMENT ✦"
            speed={2.5}
            curveAmount={180}
            interactive={true}
            paused={!isRevealed}
            className={isDarkTextTheme ? "fill-zinc-900" : "fill-white/85"}
          />
        </div>

        <div className="relative z-10 container mx-auto px-6 md:px-8 max-w-7xl">
          {/* Bottom Section: Legal & Credits */}
          <div className={legalClass}>
            <div>
              © 2026 TALHA IRFAN — ALL RIGHTS RESERVED
            </div>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
}
