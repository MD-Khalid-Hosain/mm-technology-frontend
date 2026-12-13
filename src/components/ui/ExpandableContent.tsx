"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Shows the first few lines of longer content with “Read more”. The full text
 * stays in the page (search engines read it); the button only appears when
 * the content is taller than the collapsed height.
 */
export function ExpandableContent({
  children,
  collapsedClassName = "max-h-[4.5rem]",
  className = "",
}: {
  children: ReactNode;
  /** Height while collapsed (a Tailwind max-height class). */
  collapsedClassName?: string;
  className?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      // Only measured while collapsed; once open the button stays so it can close again.
      if (element.dataset.expanded !== "true") {
        setOverflows(element.scrollHeight > element.clientHeight + 1);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const clipped = overflows && !expanded;

  return (
    <div className={className}>
      <div
        ref={ref}
        id={id}
        data-expanded={expanded}
        className={
          expanded
            ? ""
            : `${collapsedClassName} overflow-hidden ${clipped ? "[mask-image:linear-gradient(to_bottom,black_60%,transparent)]" : ""}`
        }
      >
        {children}
      </div>
      {overflows ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 inline-flex items-center gap-1 rounded-sm text-[13px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:text-sm"
        >
          {expanded ? "Read less" : "Read more"}
          <ChevronDown
            className={`h-4 w-4 transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
            strokeWidth={2.25}
            aria-hidden
          />
        </button>
      ) : null}
    </div>
  );
}
