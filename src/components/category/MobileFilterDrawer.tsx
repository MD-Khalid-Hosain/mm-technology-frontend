"use client";

import { useCallback, useEffect } from "react";
import { X } from "lucide-react";
import type { Facet } from "@/types/listing";
import { clearFilters, hasActiveFilters } from "@/lib/listing";
import { FilterSections } from "@/components/category/FilterSections";
import { useListing } from "@/components/category/ListingProvider";
import { useDialogFocus } from "@/components/layout/use-dialog-focus";

/** Filters for screens below lg, opened from the toolbar's “Filters” button. */
export function MobileFilterDrawer({
  facets,
  priceBounds,
  total,
}: {
  facets: Facet[];
  priceBounds: { min: number; max: number };
  total: number;
}) {
  const { query, navigate, isPending, mobileFiltersOpen, setMobileFiltersOpen } = useListing();
  const close = useCallback(() => setMobileFiltersOpen(false), [setMobileFiltersOpen]);
  const dialogRef = useDialogFocus<HTMLDivElement>(mobileFiltersOpen, close);

  useEffect(() => {
    if (!mobileFiltersOpen) {
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileFiltersOpen]);

  return (
    <div
      ref={dialogRef}
      id="mobile-filters"
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      inert={!mobileFiltersOpen}
      className={`fixed inset-0 z-[80] lg:hidden ${mobileFiltersOpen ? "" : "pointer-events-none"}`}
    >
      <div
        aria-hidden
        onClick={close}
        className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${
          mobileFiltersOpen ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`absolute inset-y-0 left-0 flex w-[min(88vw,22rem)] flex-col bg-white shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          mobileFiltersOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-base font-bold text-foreground">Filters</h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close filters"
            className="flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-background"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
          <FilterSections facets={facets} priceBounds={priceBounds} />
        </div>

        <div className="flex gap-2 border-t border-border p-3">
          <button
            type="button"
            onClick={() => navigate(clearFilters)}
            disabled={!hasActiveFilters(query)}
            className="h-11 flex-1 rounded border border-border text-sm font-semibold text-foreground disabled:opacity-50"
          >
            Clear All
          </button>
          <button
            type="button"
            onClick={close}
            className="h-11 flex-[1.4] rounded bg-navy text-sm font-semibold text-white"
          >
            {isPending ? "Updating…" : `Show ${total} ${total === 1 ? "product" : "products"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
