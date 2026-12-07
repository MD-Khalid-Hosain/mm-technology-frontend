"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Collapse } from "@/components/ui/Collapse";
import { Container, containerClass } from "@/components/ui/Container";

/* Collapsible store introduction above the footer; opens and closes smoothly. */
export function StoreTrustSection() {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <section className="border-t border-border bg-white" aria-label="About MM Technology">
      <h2>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className={`${containerClass} flex w-full items-center justify-between gap-4 py-3.5 text-left md:py-4`}
        >
          <span className="text-[13px] font-semibold leading-snug text-foreground sm:text-sm md:text-[15px] lg:text-base">
            MM Technology - Trusted Retail Computer Shop in Bangladesh
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform duration-300 motion-reduce:transition-none md:h-[18px] md:w-[18px] ${
              open ? "rotate-180" : ""
            }`}
            strokeWidth={2}
            aria-hidden
          />
        </button>
      </h2>

      <Collapse open={open} id={panelId}>
        <div className="border-t border-border">
          <Container className="space-y-3 py-4 text-sm leading-relaxed text-muted md:py-5 md:text-[15px] md:leading-7">
            <p>
              MM Technology is a trusted destination for laptops, branded desktops, PC
              components, peripherals, and IT accessories across Bangladesh. We focus on
              genuine products, competitive pricing, and reliable after-sales support.
            </p>
            <p>
              Browse the latest deals on processors, motherboards, graphics cards, SSDs,
              monitors, and gaming gear—with EMI options, secure payments, and delivery to
              your doorstep.
            </p>
          </Container>
        </div>
      </Collapse>
    </section>
  );
}
