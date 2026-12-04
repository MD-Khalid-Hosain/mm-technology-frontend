"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Container } from "@/components/ui/Container";

const trustTitle =
  "MM Technology - Trusted Retail Computer Shop in Bangladesh";

export function StoreTrustSection() {
  const [open, setOpen] = useState(false);

  return (
    <section
      className="border-t border-border bg-white"
      aria-label="About MM Technology"
    >
      <Container className="px-3 md:px-4">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-4 py-3.5 text-left md:py-4"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <span className="font-[family-name:var(--font-open-sans)] text-[13px] font-semibold leading-snug text-foreground sm:text-sm md:text-[15px] lg:text-base">
            {trustTitle}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#9ca3af] transition-transform md:h-[18px] md:w-[18px] ${
              open ? "rotate-180" : ""
            }`}
            strokeWidth={2}
            aria-hidden
          />
        </button>
      </Container>

      <div
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border">
            <Container className="px-3 py-4 md:px-4 md:py-5">
              <div className="space-y-3 text-sm leading-relaxed text-muted md:text-[15px] md:leading-7">
                <p>
                  MM Technology is a trusted destination for laptops, branded
                  desktops, PC components, peripherals, and IT accessories across
                  Bangladesh. We focus on genuine products, competitive pricing,
                  and reliable after-sales support.
                </p>
                <p>
                  Browse the latest deals on processors, motherboards, graphics
                  cards, SSDs, monitors, and gaming gear—with EMI options, secure
                  payments, and delivery to your doorstep.
                </p>
              </div>
            </Container>
          </div>
        </div>
      </div>
    </section>
  );
}