"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { ImageOff } from "lucide-react";

/** next/image with a neutral fallback when the source fails to load. */
export function ProductImage({ alt, className = "", ...props }: ImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center text-border ${className}`}
      >
        <ImageOff className="h-10 w-10" strokeWidth={1.5} aria-hidden />
      </span>
    );
  }

  return (
    <Image {...props} alt={alt} className={className} onError={() => setFailed(true)} />
  );
}
