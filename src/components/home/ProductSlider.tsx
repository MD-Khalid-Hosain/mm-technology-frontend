"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/types/product";
import { ProductCard } from "@/components/ui/ProductCard";

const AUTO_SCROLL_MS = 3500;
const GAP_PX = 12;

/** Square arrows overlapping card edges, vertically centered on cards. */
const sideArrowClass =
  "absolute top-1/2 z-30 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded border border-border bg-white text-muted shadow-sm transition-colors hover:border-primary/40 hover:text-primary sm:h-8 sm:w-8";

type ProductSliderProps = {
  products: Product[];
  variant?: "flash" | "standard";
};

export function ProductSlider({ products, variant = "standard" }: ProductSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const scrollableRef = useRef(false);
  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }
    scrollableRef.current = track.scrollWidth > track.clientWidth + 4;
  }, []);

  const getStep = useCallback(() => {
    const track = trackRef.current;
    if (!track?.firstElementChild) {
      return 0;
    }
    const slide = track.firstElementChild as HTMLElement;
    return slide.offsetWidth + GAP_PX;
  }, []);

  const scroll = useCallback((direction: 1 | -1) => {
    const track = trackRef.current;
    const step = getStep();
    if (!track || step <= 0) {
      return;
    }

    const max = track.scrollWidth - track.clientWidth;
    let next = track.scrollLeft + direction * step;

    if (next > max) {
      next = 0;
    } else if (next < 0) {
      next = max;
    }

    track.scrollTo({ left: next, behavior: "smooth" });
  }, [getStep]);

  useEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track) {
      return;
    }
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, products]);

  useEffect(() => {
    const autoDirection: 1 | -1 = Math.random() < 0.5 ? 1 : -1;

    const id = window.setInterval(() => {
      if (!pausedRef.current && scrollableRef.current) {
        scroll(autoDirection);
      }
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(id);
  }, [scroll, products]);

  return (
    <div
      className="relative"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
      onTouchEnd={() => {
        window.setTimeout(() => {
          pausedRef.current = false;
        }, 2500);
      }}
    >
      <button
        type="button"
        aria-label="Previous products"
        className={`${sideArrowClass} left-1 sm:left-1.5`}
        onClick={() => scroll(-1)}
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2} />
      </button>

      <div
        ref={trackRef}
        className="flex gap-3 overflow-x-scroll scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [scroll-snap-type:x_proximity] [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <ProductSlide key={product.id}>
            <ProductCard product={product} variant={variant} />
          </ProductSlide>
        ))}
      </div>

      <button
        type="button"
        aria-label="Next products"
        className={`${sideArrowClass} right-1 sm:right-1.5`}
        onClick={() => scroll(1)}
      >
        <ChevronRight className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}

function ProductSlide({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`shrink-0 snap-start basis-[calc(50%-0.375rem)] md:basis-[13.75rem] xl:basis-[14.25rem] ${className}`}
    >
      {children}
    </div>
  );
}