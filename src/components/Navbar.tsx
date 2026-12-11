"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { X, Menu, ArrowLeft } from "lucide-react";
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
            className="text-white px-5 py-2 text-[10px] font-bold tracking-widest flex items-center gap-2 cursor-pointer"
          >
            {isMenuOpen ? <X size={14} /> : <Menu size={14} />}
            {isMenuOpen ? "CLOSE" : "MENU"}
          </button>
        </div>
      </motion.header>

      {/* Mobile Menu Overlay — z-[60] to sit above header z-50 */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[60] md:hidden bg-black flex flex-col items-center justify-center p-6"
          >
            <nav className="flex flex-col items-center gap-8">
              {navLinks.map((link, idx) => (
                <motion.div
                  key={link.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 + 0.2 }}
                >
                  <Link
                    href={link.href}
                    onClick={(e) => handleNavLinkClick(e, link.href, link.label)}
                    className="text-4xl font-medium tracking-tighter text-white hover:text-white/60 transition-colors"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <Link
                  href="/#contact"
                  onClick={(e) => handleNavLinkClick(e, "/#contact", "CONTACT")}
                  className="mt-8 inline-block bg-white text-black px-10 py-4 text-[12px] font-bold uppercase tracking-[0.25em] hover:bg-gray-200 transition-colors"
                >
                  CONTACT US
                </Link>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
