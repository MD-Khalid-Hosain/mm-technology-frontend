"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { Product } from "@/types/product";
import { ProductCard } from "@/components/ui/ProductCard";
import { SectionHeader } from "@/components/ui/SectionHeader";

const AUTO_SCROLL_MS = 4000;

const controlClass =
  "flex h-8 w-8 items-center justify-center rounded border border-border bg-white text-muted transition-colors hover:border-primary/40 hover:text-primary";

/* Whole cards per view: 2 → 3 (sm) → 4 (lg) → 5 (xl). gap-3 = 0.75rem. */
const slideBasis =
  "basis-[calc((100%-0.75rem)/2)] sm:basis-[calc((100%-1.5rem)/3)] lg:basis-[calc((100%-2.25rem)/4)] xl:basis-[calc((100%-3rem)/5)]";

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

type ProductSliderProps = {
  title: string;
  titleId: string;
  subtitle?: string;
  icon?: ReactNode;
  meta?: ReactNode;
  viewAllHref?: string;
  products: Product[];
  variant?: "flash" | "standard";
};

export function ProductSlider({
  title,
  titleId,
  subtitle,
  icon,
  meta,
  viewAllHref,
  products,
  variant = "standard",
}: ProductSliderProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const interactingRef = useRef(false);
  const [scrollable, setScrollable] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  /** null = follow default (play unless reduced motion is preferred). */
  const [autoplayChoice, setAutoplayChoice] = useState<boolean | null>(null);
  const playing = scrollable && (autoplayChoice ?? !reducedMotion);

  const scroll = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current;
      const slide = track?.firstElementChild as HTMLElement | null;
      if (!track || !slide) {
        return;
      }
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = slide.offsetWidth + gap;
      const max = track.scrollWidth - track.clientWidth;
      let next = track.scrollLeft + direction * step;
      if (next > max + 2) {
        next = 0;
      } else if (next < -2) {
        next = max;
      }
      track.scrollTo({ left: next, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [reducedMotion],
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setScrollable(track.scrollWidth > track.clientWidth + 4);
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [products]);

  useEffect(() => {
    if (!playing) {
      return;
    }
    const id = window.setInterval(() => {
      if (!interactingRef.current && document.visibilityState === "visible") {
        scroll(1);
      }
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(id);
  }, [playing, scroll]);

  const controls = scrollable ? (
    <>
      <button
        type="button"
        className={controlClass}
        onClick={() => setAutoplayChoice(!playing)}
        aria-label={playing ? `Pause automatic scrolling of ${title}` : `Start automatic scrolling of ${title}`}
      >
        {playing ? (
          <Pause className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
        ) : (
          <Play className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
        )}
      </button>
      <button
        type="button"
        className={controlClass}
        onClick={() => scroll(-1)}
        aria-label={`Previous ${title}`}
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden />
      </button>
      <button
        type="button"
        className={controlClass}
        onClick={() => scroll(1)}
        aria-label={`Next ${title}`}
      >
        <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden />
      </button>
    </>
  ) : null;

  return (
    <>
      <SectionHeader
        title={title}
        titleId={titleId}
        subtitle={subtitle}
        icon={icon}
        meta={meta}
        actions={controls}
        viewAllHref={viewAllHref}
      />
      <ul
        ref={trackRef}
        className="flex snap-x snap-proximity gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        onMouseEnter={() => (interactingRef.current = true)}
        onMouseLeave={() => (interactingRef.current = false)}
        onFocus={() => (interactingRef.current = true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            interactingRef.current = false;
          }
        }}
        onTouchStart={() => (interactingRef.current = true)}
        onTouchEnd={() => {
          window.setTimeout(() => (interactingRef.current = false), 2500);
        }}
      >
        {products.map((product) => (
          <li key={product.id} className={`shrink-0 snap-start ${slideBasis}`}>
            <ProductCard product={product} variant={variant} />
          </li>
        ))}
      </ul>
    </>
  );
}
