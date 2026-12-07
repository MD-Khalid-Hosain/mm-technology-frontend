"use client";

import { useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";

/** Main image with selectable thumbnails (thumbnails only when there are several images). */
export function ProductGallery({
  images,
  alt,
  badge,
}: {
  images: string[];
  alt: string;
  /** e.g. "Save ৳1,500" */
  badge?: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)];

  return (
    <div className="mx-auto w-full max-w-md md:max-w-none">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-md border border-border bg-white p-4">
        {badge && (
          <span className="absolute left-3 top-3 z-10 rounded bg-brand-orange-strong px-2 py-1 text-xs font-semibold text-white">
            {badge}
          </span>
        )}
        <ProductImage
          key={current}
          src={current}
          alt={images.length > 1 ? `${alt}, image ${active + 1} of ${images.length}` : alt}
          width={520}
          height={520}
          preload={active === 0}
          sizes="(min-width: 1280px) 360px, (min-width: 768px) 40vw, 90vw"
          className="h-full w-full object-contain"
        />
      </div>

      {images.length > 1 && (
        <ul className="mt-3 flex flex-wrap justify-center gap-2" aria-label="Product images">
          {images.map((src, index) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-pressed={index === active}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                className={`flex h-16 w-16 items-center justify-center rounded border bg-white p-1.5 transition-colors ${
                  index === active
                    ? "border-primary ring-1 ring-primary"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <ProductImage
                  src={src}
                  alt=""
                  width={64}
                  height={64}
                  className="h-full w-full object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
