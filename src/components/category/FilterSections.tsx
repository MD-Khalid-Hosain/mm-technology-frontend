"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Collapse } from "@/components/ui/Collapse";
import type { Facet } from "@/types/listing";
import { formatBdt } from "@/lib/format";
import { useListing } from "@/components/category/ListingProvider";

type FilterSectionsProps = {
  facets: Facet[];
  priceBounds: { min: number; max: number };
};

/** Number of collapsible facet groups open by default (others start collapsed). */
const OPEN_BY_DEFAULT = 4;

/** Filter groups shared by the desktop sidebar and the mobile drawer. */
export function FilterSections({ facets, priceBounds }: FilterSectionsProps) {
  const { query } = useListing();
  const availability = facets.find((facet) => facet.key === "availability");
  const collapsible = facets.filter((facet) => facet.key !== "availability");

  return (
    <div className="divide-y divide-border">
      {availability && (
        <section className="py-3">
          <h3 className="mb-2 text-sm font-semibold text-foreground">{availability.label}</h3>
          <CheckboxList facet={availability} />
        </section>
      )}

      {priceBounds.max > priceBounds.min && (
        <section className="py-3">
          <h3 className="mb-3 text-sm font-semibold text-foreground">Price Range</h3>
          <PriceRange
            bounds={priceBounds}
            initialMin={query.minPrice ?? priceBounds.min}
            initialMax={query.maxPrice ?? priceBounds.max}
          />
        </section>
      )}

      {collapsible.map((facet, index) => (
        <CollapsibleFacet
          key={facet.key}
          facet={facet}
          defaultOpen={index < OPEN_BY_DEFAULT || (query.filters[facet.key]?.length ?? 0) > 0}
        />
      ))}
    </div>
  );
}

function CollapsibleFacet({ facet, defaultOpen }: { facet: Facet; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section className="py-1">
      <h3>
        <button
          type="button"
          className="flex w-full items-center justify-between py-2 text-left text-sm font-semibold text-foreground hover:text-primary"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
        >
          {facet.label}
          <ChevronRight
            className={`h-4 w-4 shrink-0 text-foreground transition-transform duration-300 motion-reduce:transition-none ${
              open ? "rotate-90" : ""
            }`}
            strokeWidth={2}
            aria-hidden
          />
        </button>
      </h3>
      <Collapse open={open} id={panelId}>
        <div className="pb-2">
          <CheckboxList facet={facet} />
        </div>
      </Collapse>
    </section>
  );
}

function CheckboxList({ facet }: { facet: Facet }) {
  const { query, toggleFilter } = useListing();
  const selected = query.filters[facet.key] ?? [];

  return (
    <ul className="space-y-0.5" aria-label={facet.label}>
      {facet.options.map((option) => (
        <li key={option.value}>
          <label className="flex cursor-pointer items-center gap-2.5 rounded py-1 text-[13px] text-foreground/85 hover:text-primary">
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-primary"
              checked={selected.includes(option.value)}
              onChange={() => toggleFilter(facet.key, option.value)}
            />
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            <span className="text-[11px] text-muted" aria-label={`${option.count} products`}>
              {option.count}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

const STEP = 500;

const rangeClass =
  "pointer-events-none absolute inset-x-0 top-0 h-4 w-full appearance-none bg-transparent focus:outline-none " +
  "[&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent " +
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-navy [&::-webkit-slider-thumb]:shadow " +
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-navy " +
  "[&:focus-visible::-webkit-slider-thumb]:ring-4 [&:focus-visible::-webkit-slider-thumb]:ring-primary/30";

function PriceRange({
  bounds,
  initialMin,
  initialMax,
}: {
  bounds: { min: number; max: number };
  initialMin: number;
  initialMax: number;
}) {
  const { navigate } = useListing();
  const [min, setMin] = useState(initialMin);
  const [max, setMax] = useState(initialMax);
  const [synced, setSynced] = useState({ min: initialMin, max: initialMax });
  const timer = useRef<number | undefined>(undefined);

  // URL changed (commit, chip removal, Clear All): adopt it without remounting,
  // so a keyboard user's focus stays on the slider thumb.
  if (synced.min !== initialMin || synced.max !== initialMax) {
    setSynced({ min: initialMin, max: initialMax });
    setMin(initialMin);
    setMax(initialMax);
  }
  const span = bounds.max - bounds.min;

  const commit = (nextMin: number, nextMax: number) => {
    window.clearTimeout(timer.current);
    let low = Math.max(bounds.min, Math.min(nextMin, bounds.max));
    let high = Math.max(bounds.min, Math.min(nextMax, bounds.max));
    if (low > high) [low, high] = [high, low];
    if (low === initialMin && high === initialMax) {
      setMin(low);
      setMax(high);
      return;
    }
    navigate((current) => ({
      ...current,
      minPrice: low <= bounds.min ? null : low,
      maxPrice: high >= bounds.max ? null : high,
    }));
  };

  const schedule = (nextMin: number, nextMax: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(nextMin, nextMax), 600);
  };

  const onEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      commit(min, max);
    }
  };

  const left = ((Math.min(min, max) - bounds.min) / span) * 100;
  const right = 100 - ((Math.max(min, max) - bounds.min) / span) * 100;

  return (
    <div>
      <div className="relative mx-2 h-4">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-border" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-navy"
          style={{ left: `${left}%`, right: `${right}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          aria-valuetext={formatBdt(min)}
          min={bounds.min}
          max={bounds.max}
          step={STEP}
          value={min}
          className={rangeClass}
          onChange={(e) => {
            const value = Math.min(Number(e.target.value), max);
            setMin(value);
            schedule(value, max);
          }}
        />
        <input
          type="range"
          aria-label="Maximum price"
          aria-valuetext={formatBdt(max)}
          min={bounds.min}
          max={bounds.max}
          step={STEP}
          value={max}
          className={rangeClass}
          onChange={(e) => {
            const value = Math.max(Number(e.target.value), min);
            setMax(value);
            schedule(min, value);
          }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <PriceInput
          label="Minimum price"
          value={min}
          onChange={(value) => setMin(value)}
          onBlur={() => commit(min, max)}
          onKeyDown={onEnter}
        />
        <span className="text-muted" aria-hidden>
          –
        </span>
        <PriceInput
          label="Maximum price"
          value={max}
          onChange={(value) => setMax(value)}
          onBlur={() => commit(min, max)}
          onKeyDown={onEnter}
        />
      </div>
    </div>
  );
}

function PriceInput({
  label,
  value,
  onChange,
  onBlur,
  onKeyDown,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  onBlur: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}): ReactNode {
  return (
    <label className="flex h-9 min-w-0 flex-1 items-center gap-1 rounded border border-border bg-white px-2 text-[13px] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      <span className="text-muted" aria-hidden>
        ৳
      </span>
      <span className="sr-only">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={STEP}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="w-full min-w-0 bg-transparent text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </label>
  );
}
