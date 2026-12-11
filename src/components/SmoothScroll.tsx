"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Sections mount in separate chunks, so ScrollTriggers are not created in page
 * order. Sorting by start position first makes triggers below a pinned section
 * (Works) include the pin's extra scroll distance.
 */
function refreshScrollTriggers() {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  // 1. Prevent default browser scroll restoration on route navigation
  useEffect(() => {
    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // 2. Initialize and manage Lenis instance
  useEffect(() => {
    if (typeof window === "undefined") return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 767px)");

    const destroyLenis = () => {
      const lenis = lenisRef.current;
      if (!lenis) return;

      // Remove the GSAP Ticker callback
      if ((lenis as any)._tickerCallback) {
        gsap.ticker.remove((lenis as any)._tickerCallback);
      }

      lenis.destroy();
      lenisRef.current = null;
    };

    const createLenis = () => {
      if (lenisRef.current) return;

      const lenis = new Lenis({
        lerp: 0.06,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.8,
      });

      lenisRef.current = lenis;

      // Synchronize ScrollTrigger updates with Lenis scroll movements
      lenis.on("scroll", ScrollTrigger.update);

      // Synchronize Lenis frames with the GSAP Ticker rendering thread
      const tickerCallback = (time: number) => {
        lenis.raf(time * 1000);
      };

      gsap.ticker.add(tickerCallback);

      // Store reference on lenis object for cleanup
      (lenis as any)._tickerCallback = tickerCallback;

      // Set lag smoothing to 0 to prevent GSAP jumps on heavy loads
      gsap.ticker.lagSmoothing(0);
    };

    const syncLenisState = () => {
      const shouldEnable = !reducedMotionQuery.matches && !mobileQuery.matches;

      if (shouldEnable) {
        createLenis();
      } else {
        destroyLenis();
      }
    };

    syncLenisState();

    reducedMotionQuery.addEventListener("change", syncLenisState);
    mobileQuery.addEventListener("change", syncLenisState);

    return () => {
      reducedMotionQuery.removeEventListener("change", syncLenisState);
      mobileQuery.removeEventListener("change", syncLenisState);
      destroyLenis();
    };
  }, []);

  // 3. Keep ScrollTrigger positions current when the page height changes after
  // first measure (content-visibility sections rendering, accordions, images).
  useEffect(() => {
    if (typeof window === "undefined" || typeof ResizeObserver === "undefined") return;
    let timer = 0;
    let lastHeight = document.documentElement.scrollHeight;
    const observer = new ResizeObserver(() => {
      const height = document.documentElement.scrollHeight;
      if (Math.abs(height - lastHeight) < 2) return;
      lastHeight = height;
      window.clearTimeout(timer);
      timer = window.setTimeout(refreshScrollTriggers, 200);
    });
    observer.observe(document.body);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  // 4. Reset scroll position to top (0, 0) immediately whenever pathname changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Reset native window scroll
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });

    // Reset Lenis smooth scroll
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }

    // Refresh GSAP ScrollTrigger bounds for the new page layout
    const timer = setTimeout(refreshScrollTriggers, 100);

    return () => clearTimeout(timer);
  }, [pathname]);

  return <>{children}</>;
}