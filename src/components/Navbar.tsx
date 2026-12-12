"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { RollText } from "./ui/RollText";
import { useMagnetic } from "@/hooks/useMagnetic";
import { useTheme } from "@/components/ui/ThemeProvider";

const navLinks = [
  { label: "HOME", href: "/" },
  { label: "PROJECTS", href: "/projects" },
  { label: "SERVICES", href: "/#services" },
  { label: "PROCESS", href: "/#process" },
  { label: "CONTACT", href: "/#contact" },
];

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/talhairfandev" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/talhairfandev/" },
  { label: "GitHub", href: "https://github.com/talhairfandev" },
  { label: "X", href: "https://x.com/talhafrompak" },
];

// Same curtain curve as the preloader.
const CURTAIN_EASE = [0.76, 0, 0.24, 1] as const;
const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

function MagneticWrapper({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useMagnetic(ref, 0.3);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  // Check if we are on a project details page (/projects/[id])
  const isProjectDetailPage = pathname ? /^\/projects\/.+/.test(pathname) : false;

  // Prevent scrolling when menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isMenuOpen]);

  const menuRef = useRef<HTMLDivElement>(null);

  // Escape closes the menu; focus moves into it when it opens.
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => menuRef.current?.querySelector<HTMLElement>("a")?.focus(), 350);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [isMenuOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && !!pathname?.startsWith(href));

  const handleNavLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, label: string) => {
    // Always close the mobile menu when a nav link is tapped.
    setIsMenuOpen(false);

    if (label === "CONTACT" || href.endsWith("#contact")) {
      e.preventDefault();
      if (pathname !== "/") {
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
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="fixed top-8 left-0 right-0 z-[70] flex justify-between items-center px-6 md:px-10 pointer-events-none font-sans mix-blend-difference"
      >
        {/* Logo / Back Link */}
        {isProjectDetailPage ? (
          <MagneticWrapper className="pointer-events-auto group">
            <Link href="/projects" className="text-[10px] font-bold uppercase tracking-[0.25em] text-white flex items-center gap-2 group">
              <ArrowLeft size={12} className="transition-transform group-hover:-translate-x-1" />
              <span className="hidden sm:inline"><RollText>BACK TO SELECTION</RollText></span>
              <span className="sm:hidden"><RollText>BACK</RollText></span>
            </Link>
          </MagneticWrapper>
        ) : (
          <MagneticWrapper className="pointer-events-auto">
            <Link href="/" className="text-xl font-bold tracking-tighter text-white">
              <motion.span
                initial="initial"
                whileHover="hover"
                className="flex items-center"
              >
                {"TALHA".split("").map((char, i) => (
                  <motion.span
                    key={i}
                    variants={{
                      initial: { y: 0, scale: 1, rotate: 0 },
                      hover: {
                        y: [0, -8, 2, 0],
                        scale: [1, 1.15, 0.95, 1],
                        rotate: [0, -12, 8, 0],
                        transition: {
                          duration: 0.6,
                          ease: "easeOut",
                          delay: i * 0.045,
                        }
                      }
                    }}
                    className="inline-block origin-bottom"
                  >
                    {char}
                  </motion.span>
                ))}
                <motion.span
                  variants={{
                    initial: { scale: 1, rotate: 0, y: -4 },
                    hover: {
                      scale: [1, 1.3, 1],
                      rotate: [0, 360],
                      transition: {
                        duration: 0.8,
                        ease: "easeInOut",
                        delay: 0.2,
                      }
                    }
                  }}
                  className="inline-block origin-center ml-0.5 text-xs font-semibold"
                >
                  ®
                </motion.span>
              </motion.span>
            </Link>
          </MagneticWrapper>
        )}

        {/* Desktop Nav */}
        <nav className="pointer-events-auto flex items-center text-white h-12 md:h-[52px] hidden md:flex font-sans">
          <div className="flex items-center gap-8">
            {navLinks.map((link) => (
              <MagneticWrapper key={link.label}>
                <Link
                  href={link.href}
                  onClick={(e) => handleNavLinkClick(e, link.href, link.label)}
                  className="text-[14px] font-bold uppercase tracking-normal transition-opacity whitespace-nowrap"
                >
                  <RollText>{link.label}</RollText>
                </Link>
              </MagneticWrapper>
            ))}
            {/* Theme Toggle */}
            <MagneticWrapper>
              <button
                onClick={toggleTheme}
                className="text-[14px] font-bold uppercase tracking-normal transition-opacity whitespace-nowrap cursor-pointer"
                aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              >
                <RollText>{theme === "light" ? "DARK" : "LIGHT"}</RollText>
              </button>
            </MagneticWrapper>
          </div>
        </nav>

        {/* Mobile nav toggle and theme toggle */}
        <div className="flex items-center gap-4 md:hidden pointer-events-auto">
          <button
            onClick={toggleTheme}
            className="text-white px-3 py-2 text-[10px] font-bold tracking-widest flex items-center gap-2 cursor-pointer"
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          >
            {theme === "light" ? "DARK" : "LIGHT"}
          </button>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="text-white pl-3 pr-1 py-2 text-[10px] font-bold tracking-widest flex items-center gap-3 cursor-pointer"
          >
            <span className="w-11 text-right">{isMenuOpen ? "CLOSE" : "MENU"}</span>
            {/* Two lines that morph into an X */}
            <span aria-hidden="true" className="relative block h-3 w-5">
              <motion.span
                className="absolute left-0 top-[3px] h-px w-full bg-current"
                animate={isMenuOpen ? { y: 3, rotate: 45 } : { y: 0, rotate: 0 }}
                transition={{ duration: 0.45, ease: REVEAL_EASE }}
              />
              <motion.span
                className="absolute left-0 top-[9px] h-px w-full bg-current"
                animate={isMenuOpen ? { y: -3, rotate: -45 } : { y: 0, rotate: 0 }}
                transition={{ duration: 0.45, ease: REVEAL_EASE }}
              />
            </span>
          </button>
        </div>
      </motion.header>

      {/* Mobile menu: curtain panel under the header (z-[70], which stays visible
          with its CLOSE button). */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            id="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 0.6, ease: CURTAIN_EASE, delay: 0.1 } }}
            transition={{ duration: 0.75, ease: CURTAIN_EASE }}
            className="fixed inset-0 z-[60] md:hidden flex flex-col bg-[#070707] text-white px-6 pt-28 pb-8"
          >
            {/* Faint grid texture for depth */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:linear-gradient(to_right,white_1px,transparent_1px)] [background-size:25%_100%]"
            />

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.45, duration: 0.5 } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              className="relative mb-6 font-mono text-[10px] uppercase tracking-[0.25em] text-white/40"
            >
              [ Menu ]
            </motion.span>

            <nav className="relative">
              <ul className="border-t border-white/10">
                {navLinks.map((link, idx) => {
                  const active = isActive(link.href);
                  return (
                    <li key={link.label} className="border-b border-white/10">
                      <Link
                        href={link.href}
                        onClick={(e) => handleNavLinkClick(e, link.href, link.label)}
                        aria-current={active ? "page" : undefined}
                        className="group flex items-center gap-4 py-3 [@media(min-height:760px)]:py-4 focus-visible:outline-none"
                      >
                        <span className="w-7 shrink-0 font-mono text-[11px] tabular-nums text-white/40">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {/* Masked line: the label rises out of its own row */}
                        <span className="flex-1 overflow-hidden py-1">
                          <motion.span
                            className={`block text-[2.2rem] [@media(min-height:760px)]:text-[2.6rem] leading-none font-medium tracking-tighter capitalize transition-colors group-focus-visible:text-white/60 group-active:text-white/60 ${active ? "text-white" : "text-white/85"}`}
                            initial={{ y: "110%" }}
                            animate={{ y: "0%", transition: { duration: 0.8, ease: REVEAL_EASE, delay: 0.3 + idx * 0.06 } }}
                            exit={{ y: "110%", transition: { duration: 0.35, ease: CURTAIN_EASE, delay: idx * 0.025 } }}
                          >
                            {link.label.toLowerCase()}
                          </motion.span>
                        </span>
                        <motion.span
                          aria-hidden="true"
                          className="shrink-0 text-white/50"
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0, transition: { duration: 0.5, delay: 0.5 + idx * 0.06 } }}
                          exit={{ opacity: 0, transition: { duration: 0.15 } }}
                        >
                          {active ? (
                            <span className="block h-2 w-2 rounded-full bg-white" />
                          ) : (
                            <ArrowUpRight size={18} strokeWidth={1.5} />
                          )}
                        </motion.span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Footer: socials + call to action */}
            <motion.div
              className="relative mt-auto flex flex-col gap-6 pt-8"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: REVEAL_EASE, delay: 0.65 } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/60">
                {socialLinks.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white focus-visible:text-white">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>

              <Link
                href="/#contact"
                onClick={(e) => handleNavLinkClick(e, "/#contact", "CONTACT")}
                className="flex items-center justify-between rounded-full bg-white pl-6 pr-2 py-2 text-black"
              >
                <span className="text-[12px] font-bold uppercase tracking-[0.2em]">Start a project</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white">
                  <ArrowUpRight size={16} />
                </span>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
