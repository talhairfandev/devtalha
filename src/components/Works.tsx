"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import MediaRenderer from "@/components/ui/MediaRenderer";
import ParallaxMedia from "@/components/ui/ParallaxMedia";
import BlurText from "./BlurText";
import type { WorksItem } from "@/types/content";

type WorksProps = {
  data?: WorksItem[] | null;
  featuredCount?: number;
  sectionId?: string;
  label?: string;
  heading?: string;
  showViewAll?: boolean;
};

type ShowcaseProject = {
  id: string;
  title: string;
  type: string;
  location: string;
  image: string;
  year: number | null;
};

const EASE = [0.22, 1, 0.36, 1] as const;

const noop = () => () => {};
/** False during server render and hydration, true afterwards, so the first client render matches the HTML. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

/** "https://foo.vercel.app/" or "foo.vercel.app" -> "foo.vercel.app" */
function toDomain(url: string | null | undefined) {
  return (url ?? "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

function toYear(date: string | null | undefined) {
  if (!date) return null;
  const year = new Date(date).getFullYear();
  return Number.isFinite(year) ? year : null;
}

type Tile = "solo" | "wide" | "narrow";

/**
 * Repeating pattern of two wide tiles then three narrow ones. A final row that
 * would leave an empty column is widened instead (two leftovers -> wide,
 * one leftover -> full width).
 */
function tileFor(index: number, total: number): Tile {
  if (total === 1) return "solo";
  const groupStart = index - (index % 5);
  if (index % 5 < 2) return groupStart + 1 < total ? "wide" : "solo";
  const narrowCount = Math.min(3, total - groupStart - 2);
  if (narrowCount === 3) return "narrow";
  return narrowCount === 2 ? "wide" : "solo";
}

const TILE = {
  solo: { col: "sm:col-span-2 lg:col-span-6", frame: "aspect-[4/5] sm:aspect-[21/9]" },
  wide: { col: "lg:col-span-3", frame: "aspect-[4/5] sm:aspect-[16/10]" },
  narrow: { col: "lg:col-span-2", frame: "aspect-[4/5]" },
} as const;

/*
 * Project images are wide (~1.9:1) website screenshots shown with object-cover,
 * so in a tall frame the rendered image is much wider than the frame itself.
 * These `sizes` describe that rendered width so the browser fetches a file big
 * enough to stay sharp (frame-width sizes made them blurry).
 */
const SIZES: Record<Tile, string> = {
  solo: "(min-width: 640px) 100vw, 240vw",
  wide: "(min-width: 1024px) 60vw, (min-width: 640px) 60vw, 240vw",
  narrow: "(min-width: 1024px) 80vw, (min-width: 640px) 60vw, 240vw",
};

function ProjectHoverFrame({ project, tile }: { project: ShowcaseProject; tile: Tile }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const hydrated = useHydrated();
  // Only honour the motion setting after hydration (the server cannot know it).
  const reducedMotion = hydrated && !!prefersReduced;
  const [active, setActive] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const normalizedX = useMotionValue(0.5);
  const normalizedY = useMotionValue(0.5);

  const followX = useSpring(pointerX, { stiffness: 260, damping: 28, mass: 0.6 });
  const followY = useSpring(pointerY, { stiffness: 260, damping: 28, mass: 0.6 });
  const driftX = useSpring(normalizedX, { stiffness: 90, damping: 20, mass: 0.8 });
  const driftY = useSpring(normalizedY, { stiffness: 90, damping: 20, mass: 0.8 });

  const shiftX = useTransform(driftX, [0, 1], ["1.6%", "-1.6%"]);
  const shiftY = useTransform(driftY, [0, 1], ["1.6%", "-1.6%"]);

  const light = useMotionTemplate`radial-gradient(420px circle at ${followX}px ${followY}px, rgb(255 255 255 / 0.55), transparent 65%)`;

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || reducedMotion) return;

    const root = frame.closest("article") ?? frame;
    let inside = false;

    const updateActive = (next: boolean) => {
      if (next === inside) return;
      inside = next;
      setActive(next);
    };

    const handleMove = (event: PointerEvent) => {
      // Mouse only: touch devices keep the static card.
      if (event.pointerType !== "mouse") return;

      const rect = frame.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const within = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;

      // Start the pill under the cursor instead of springing in from the corner.
      if (within && !inside) {
        followX.jump(x);
        followY.jump(y);
      }

      pointerX.set(x);
      pointerY.set(y);

      if (within) {
        normalizedX.set(x / rect.width);
        normalizedY.set(y / rect.height);
      }

      updateActive(within);
    };

    const handleLeave = () => {
      updateActive(false);
      normalizedX.set(0.5);
      normalizedY.set(0.5);
    };

    root.addEventListener("pointermove", handleMove);
    root.addEventListener("pointerleave", handleLeave);
    return () => {
      root.removeEventListener("pointermove", handleMove);
      root.removeEventListener("pointerleave", handleLeave);
    };
  }, [reducedMotion, pointerX, pointerY, normalizedX, normalizedY, followX, followY]);

  return (
    <div ref={frameRef} data-cursor="none" className={`relative overflow-hidden rounded-md ${TILE[tile].frame}`}>
      <motion.div
        className="absolute inset-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
        initial={false}
        animate={{ clipPath: active ? "inset(10px round 14px)" : "inset(0px round 0px)" }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        {/* Hover zoom + pointer drift. Scroll parallax runs on the layer inside. */}
        <motion.div
          className="absolute inset-0"
          style={reducedMotion ? undefined : { x: shiftX, y: shiftY }}
          initial={false}
          animate={{ scale: active ? 1.08 : 1 }}
          transition={{ duration: 1.4, ease: EASE }}
        >
          {project.image ? (
            <ParallaxMedia strength={5}>
              <MediaRenderer
                src={project.image}
                alt={project.title}
                fill
                sizes={SIZES[tile]}
                quality={90}
                className="object-cover"
                videoClassName="absolute inset-0 h-full w-full object-cover"
              />
            </ParallaxMedia>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.12),transparent_55%),linear-gradient(135deg,#171717,#262626)]" />
          )}
        </motion.div>

        {/* Soft spotlight that follows the cursor */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{ background: light }}
          initial={false}
          animate={{ opacity: active ? 1 : 0 }}
          transition={{ duration: 0.6 }}
        />

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/25" />

        {/* Decorative repeat of the caption title; hidden from screen readers. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
          <span
            className={`max-w-[16ch] text-center text-3xl font-medium leading-none tracking-tight transition-[transform,opacity] duration-700 sm:text-4xl ${
              project.image ? "text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.45)]" : "text-neutral-100"
            }`}
            style={{ transform: active ? "scale(0.96)" : "scale(1)", opacity: active ? 0 : 1 }}
          >
            {project.title}
          </span>
        </div>
      </motion.div>

      {/* "View" pill that follows the cursor */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10 -ml-11 -mt-11 flex size-22 items-center justify-center gap-1 rounded-full bg-white/90 text-sm font-medium text-black shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md"
          style={{ x: followX, y: followY }}
          initial={false}
          animate={{ scale: active ? 1 : 0, opacity: active ? 1 : 0 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          View
          <ArrowUpRight className="size-3.5" />
        </motion.div>
      )}
    </div>
  );
}

export default function Works({
  data,
  featuredCount,
  sectionId = "work",
  label = "[ SELECTED PROJECTS ]",
  heading = "Projects.",
  showViewAll = true,
}: WorksProps) {
  const all: ShowcaseProject[] = (data ?? []).map((w) => ({
    id: w.id,
    title: w.title,
    type: w.client?.trim() ?? "",
    location: toDomain(w.project_url),
    image: w.image_url?.trim() ?? "",
    year: toYear(w.created_at),
  }));
  const projects = typeof featuredCount === "number" ? all.slice(0, featuredCount) : all;

  if (!projects.length) return null;

  return (
    <section id={sectionId} className="border-t border-neutral-200 py-24 sm:py-32 dark:border-neutral-800">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-neutral-500">{label}</p>
            <h2 className="text-4xl font-medium tracking-tight sm:text-5xl md:text-7xl">
              <BlurText text={heading} delay={60} animateBy="letters" direction="bottom" className="inline-flex" />
            </h2>
          </div>

          {showViewAll ? (
            <Link
              href="/projects"
              className="rounded-full border border-neutral-300 px-5 py-3 text-sm transition hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-100"
            >
              All projects →
            </Link>
          ) : null}
        </div>

        <div className="mt-16 grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-6">
          {projects.map((project, index) => {
            const tile = tileFor(index, projects.length);
            const meta = [project.type, project.location].filter(Boolean).join(" · ");

            return (
              <article key={project.id} className={TILE[tile].col}>
                <Link href={`/projects/${project.id}`} className="group relative block">
                  <ProjectHoverFrame project={project} tile={tile} />

                  <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-start gap-x-4 text-sm">
                    <span className="font-mono text-xs leading-5">[ {String(index + 1).padStart(2, "0")} ]</span>

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium leading-5">{project.title}</h3>
                      {meta ? <p className="truncate leading-5 text-neutral-500">{meta}</p> : null}
                    </div>

                    {project.year ? <span className="font-mono text-xs leading-5">© {project.year}</span> : null}
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
