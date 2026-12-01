"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Preloader() {
  const [isComplete, setIsComplete] = useState(false);
  const [status, setStatus] = useState<"active" | "exiting">("active");

  useEffect(() => {
    // Check if the user has already loaded the site in this session
    const hasVisited = sessionStorage.getItem("portfolio-visited");
    if (hasVisited === "true") {
      setIsComplete(true);
      return;
    }

    // Lock page scroll
    document.body.style.overflow = "hidden";

    // Set timeout to trigger exit transition
    const timer = setTimeout(() => {
      setStatus("exiting");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("preloader-complete"));
      }
    }, 1800); // Elegant speed: 1.8s total preloader duration

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "unset";
    };
  }, []);

  if (isComplete) return null;

  const name = "TALHA IRFAN";

  return (
    <div id="preloader-root" className="fixed inset-0 w-full h-full z-[99999] overflow-hidden select-none pointer-events-none touch-none flex items-center justify-center">
      {/* Background curtain: slides up, edge curve scales with width so it stays subtle on mobile */}
      <motion.div
        className="absolute inset-0 z-10 bg-[#070707] pointer-events-auto"
        initial={{ y: "0%" }}
        animate={
          status === "exiting"
            ? {
                y: "-100%",
                borderBottomLeftRadius: "50% clamp(16px, 4vw, 64px)",
                borderBottomRightRadius: "50% clamp(16px, 4vw, 64px)",
              }
            : { y: "0%" }
        }
        transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
        onAnimationComplete={() => {
          if (status === "exiting") {
            setIsComplete(true);
            sessionStorage.setItem("portfolio-visited", "true");
            document.body.style.overflow = "unset";
          }
        }}
      />
      {/* Center Text (Elegant masked slide-up letter transition) */}
      <div className="z-20 pointer-events-auto flex items-center justify-center px-4">
        <AnimatePresence>
          {status === "active" && (
            <motion.div
              role="status"
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={{
                visible: {
                  transition: {
                    staggerChildren: 0.12,
                  }
                },
                exit: {
                  y: "-100vh",
                  transition: {
                    duration: 0.85,
                    ease: [0.76, 0, 0.24, 1]
                  }
                }
              }}
              className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight font-sans text-white leading-none text-center flex items-center justify-center gap-[0.3em] select-none"
            >
              {name.split(" ").map((word, index) => (
                <span key={index} className="inline-block overflow-hidden py-2 -my-2">
                  <motion.span
                    className="inline-block"
                    variants={{
                      hidden: { y: "110%" },
                      visible: {
                        y: 0,
                        transition: { duration: 0.8, ease: [0.215, 0.61, 0.355, 1] },
                      },
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}