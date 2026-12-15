"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

/** Screen-only bar above printable sheets: back link, document switch and Print / Save as PDF. */
export function PrintToolbar({
  title,
  backHref,
  backLabel,
  switchHref,
  switchLabel,
}: {
  title: string;
  backHref: string;
  backLabel: string;
  /** e.g. from the invoice to the packing slip of the same orders. */
  switchHref?: string;
  switchLabel?: string;
}) {
  return (
    <div className="sticky top-0 z-10 border-b border-border bg-white/95 shadow-sm backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          {backLabel}
        </Link>
        <p className="mr-auto text-sm font-semibold text-navy">{title}</p>
        {switchHref ? (
          <Link
            href={switchHref}
            className="inline-flex h-9 items-center rounded-md border border-border bg-white px-3 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            {switchLabel}
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
        >
          <Printer className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
