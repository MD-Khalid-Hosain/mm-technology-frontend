/* eslint-disable @next/next/no-img-element -- print-only sheet: plain eager <img> so everything is loaded before printing */
import { createPortal } from "react-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { BRAND_LOGO_SRC, siteContact } from "@/lib/site";
import { formatBdt } from "@/lib/format";
import { QUOTE_NOTE, QUOTE_TITLE, quoteDate, type SummaryRow } from "@/components/pc-builder/build-summary";

const contacts = [
  { icon: MapPin, label: "Address", value: siteContact.address },
  { icon: Phone, label: "Phone", value: siteContact.hotlineLabel },
  { icon: Mail, label: "Email", value: siteContact.email },
];

/**
 * Print-only quotation, rendered straight into <body> while printing so the
 * print stylesheet can hide the rest of the page ("Download PDF").
 */
export function BuildPrintSheet({ rows, total }: { rows: SummaryRow[]; total: number }) {
  return createPortal(
    <div id="build-print" className="bg-white p-8 text-[13px] leading-snug text-foreground">
      {/* Letterhead: logo + store contact details */}
      <header className="flex items-center justify-between gap-6 border-b-2 border-navy pb-4">
        <img src={BRAND_LOGO_SRC} alt="MM Technology" className="h-14 w-auto" />
        <ul className="space-y-1 text-right text-[12px] text-foreground">
          {contacts.map(({ icon: Icon, label, value }) => (
            <li key={label} className="flex items-center justify-end gap-1.5">
              <span className="sr-only">{label}: </span>
              {value}
              <Icon className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.25} aria-hidden />
            </li>
          ))}
        </ul>
      </header>

      <div className="mt-5 flex items-end justify-between">
        <h1 className="text-xl font-bold text-navy">{QUOTE_TITLE}</h1>
        <p className="text-muted">Date: {quoteDate()}</p>
      </div>

      <table className="mt-3 w-full border-collapse">
        <thead>
          <tr className="bg-navy text-left text-white">
            <th className="w-8 px-3 py-2.5 font-semibold">#</th>
            <th className="w-32 px-3 py-2.5 font-semibold">Component</th>
            <th className="px-3 py-2.5 font-semibold">Product</th>
            <th className="px-3 py-2.5 text-right font-semibold">Price</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.component} className="break-inside-avoid border-b border-border even:bg-background">
              <td className="px-3 py-2 align-middle text-muted">{index + 1}</td>
              <td className="px-3 py-2 align-middle font-semibold">{row.component}</td>
              <td className="px-3 py-2 align-middle">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-white p-0.5">
                    <img src={row.image} alt="" className="max-h-full max-w-full object-contain" />
                  </span>
                  <span>{row.product}</span>
                </div>
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-right align-middle font-semibold">{formatBdt(row.price)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="break-inside-avoid bg-primary/10">
            <td colSpan={3} className="px-3 py-3 text-base font-bold text-navy">
              Total ({rows.length} item{rows.length === 1 ? "" : "s"})
            </td>
            <td className="whitespace-nowrap px-3 py-3 text-right text-lg font-bold text-primary">{formatBdt(total)}</td>
          </tr>
        </tfoot>
      </table>

      <p className="mt-6 text-muted">{QUOTE_NOTE}</p>
      <p className="mt-1 text-muted">Thank you for choosing MM Technology.</p>
    </div>,
    document.body,
  );
}
