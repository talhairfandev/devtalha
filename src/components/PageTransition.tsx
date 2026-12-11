"use client";

import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useState } from "react";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);
  const [hasNavigated, setHasNavigated] = useState(false);

  // The overlay is only needed for client-side route changes. Rendering it on
  // first load adds a fixed full-screen text node that Chrome picks as the LCP
  // element (and delays it until hydration), so mount it after the first navigation.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setHasNavigated(true);
  }

  const showOverlay = hasNavigated;
  return (
    <div className="relative w-full h-full">
      <AnimatePresence initial={false} mode="wait">
        {showOverlay ? (
          <motion.div
            key={pathname}
            initial={{ scaleY: 1, opacity: 0.16 }}
            animate={{ scaleY: 0, opacity: 0 }}
            exit={{ scaleY: 1, opacity: 0.08 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={{ originY: 1 }}
            aria-hidden="true"
            className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center bg-gradient-to-b from-black/20 via-black/10 to-transparent"
          >
            <motion.span
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0.18 }}
              transition={{ duration: 0.24 }}
              className="text-4xl md:text-6xl font-bold tracking-tighter text-white/70"
            >
              TALHAAr
            </motion.span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="relative w-full h-full">{children}</div>
    </div>
  );
}
