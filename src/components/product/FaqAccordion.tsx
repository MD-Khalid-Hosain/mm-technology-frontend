"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Collapse } from "@/components/ui/Collapse";
import type { ProductFaq } from "@/types/product";

/** FAQ list; each answer opens and closes with a smooth height transition. */
export function FaqAccordion({ faqs }: { faqs: ProductFaq[] }) {
  return (
    <div className="divide-y divide-border rounded border border-border">
      {faqs.map((faq) => (
        <FaqItem key={faq.question} faq={faq} />
      ))}
    </div>
  );
}

function FaqItem({ faq }: { faq: ProductFaq }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div>
      <h3>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-[13px] font-medium text-foreground transition-colors hover:text-primary md:px-4"
        >
          {faq.question}
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform duration-300 motion-reduce:transition-none ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden
          />
        </button>
      </h3>
      <Collapse open={open} id={panelId}>
        <p className="px-3 pb-3 text-[13px] leading-relaxed text-foreground/85 md:px-4">{faq.answer}</p>
      </Collapse>
    </div>
  );
}
