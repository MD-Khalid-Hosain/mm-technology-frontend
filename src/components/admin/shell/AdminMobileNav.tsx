"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ExternalLink, Menu, X } from "lucide-react";
import { useDialogFocus } from "@/components/layout/use-dialog-focus";
import { cx } from "@/components/admin/ui/cx";
import { AdminLogo } from "./AdminLogo";
import { AdminNavList } from "./AdminNavList";

/** Menu button and left navy drawer for screens below lg. */
export function AdminMobileNav() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const dialogRef = useDialogFocus<HTMLDivElement>(open, close);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
        aria-expanded={open}
        aria-controls="admin-mobile-nav"
        className="-ml-1.5 flex h-10 w-10 items-center justify-center rounded-md text-foreground transition-colors hover:bg-background lg:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={2.25} aria-hidden />
      </button>

      <div
        ref={dialogRef}
        id="admin-mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Admin menu"
        inert={!open}
        className={cx("fixed inset-0 z-50 lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")}
      >
        <div
          aria-hidden
          onClick={close}
          className={cx(
            "absolute inset-0 bg-black/55 transition-opacity duration-300 motion-reduce:transition-none",
            open ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          className={cx(
            "absolute inset-y-0 left-0 flex w-[min(82vw,18rem)] flex-col bg-navy shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex items-center gap-2 px-4 pb-2 pt-4">
            <Link href="/admin" onClick={close} className="flex-1 rounded-lg bg-white px-3 py-2" aria-label="Admin dashboard">
              <AdminLogo className="h-8 w-auto object-contain" />
            </Link>
            <button
              type="button"
              onClick={close}
              aria-label="Close admin menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" strokeWidth={2.25} aria-hidden />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <AdminNavList onNavigate={close} />
          </div>
          <div className="border-t border-white/10 px-4 py-3">
            <Link
              href="/"
              target="_blank"
              onClick={close}
              className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white"
            >
              <ExternalLink className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
              View Store
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
