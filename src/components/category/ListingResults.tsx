"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { PER_PAGE_OPTIONS } from "@/lib/listing";
import { useListing } from "@/components/category/ListingProvider";

/** Dims the grid while a filter change is loading. */
export function ListingResults({ children }: { children: ReactNode }) {
  const { isPending } = useListing();
  return (
    <div
      aria-busy={isPending}
      className={`transition-opacity duration-200 ${isPending ? "pointer-events-none opacity-60" : ""}`}
    >
      {children}
    </div>
  );
}

export function PerPageSelect() {
  const { query, navigate } = useListing();

  return (
    <label className="relative">
      <span className="sr-only">Products per page</span>
      <select
        value={query.perPage}
        onChange={(e) => navigate((current) => ({ ...current, perPage: Number(e.target.value) }))}
        className="h-9 cursor-pointer appearance-none rounded border border-border bg-white pl-3 pr-8 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      >
        {PER_PAGE_OPTIONS.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground"
        aria-hidden
      />
    </label>
  );
}
