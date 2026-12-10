"use client";

import Link from "next/link";
import { ChevronDown, ExternalLink, LayoutDashboard, LogOut } from "lucide-react";
import { adminLogout } from "@/app/admin/actions";
import { usePopover } from "@/components/admin/ui/use-popover";
import { cx } from "@/components/admin/ui/cx";

type Props = { name: string; email: string; role: string; initials: string };

const itemClass =
  "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:bg-background focus-visible:outline-none";

/** Signed-in staff member in the top bar, with a menu holding Logout. */
export function AdminUserDropdown({ name, email, role, initials }: Props) {
  const { open, toggle, close, rootRef, triggerRef, onBlur } = usePopover();

  return (
    <div ref={rootRef} className="relative" onBlur={onBlur}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Account menu for ${name}`}
        className="flex items-center gap-2.5 rounded-md py-1 pl-1 pr-1.5 transition-colors hover:bg-background sm:pr-2"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white" aria-hidden>
          {initials}
        </span>
        <span className="hidden min-w-0 text-left leading-tight sm:block">
          <span className="block max-w-40 truncate text-sm font-semibold text-foreground">{name}</span>
          <span className="block truncate text-xs text-muted">{role}</span>
        </span>
        <ChevronDown
          className={cx("hidden h-4 w-4 text-muted transition-transform sm:block", open && "rotate-180")}
          strokeWidth={2.25}
          aria-hidden
        />
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-64 animate-drop-in rounded-lg border border-border bg-white p-1.5 shadow-xl">
          <div className="border-b border-border px-3 pb-3 pt-2">
            <p className="truncate text-sm font-semibold text-foreground">{name}</p>
            <p className="truncate text-xs text-muted">{email}</p>
            <span className="mt-2 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
              {role}
            </span>
          </div>
          <div className="py-1.5">
            <Link href="/admin" onClick={() => close()} className={itemClass}>
              <LayoutDashboard className="h-4 w-4 text-muted" strokeWidth={2} aria-hidden />
              Dashboard
            </Link>
            <Link href="/" target="_blank" onClick={() => close()} className={itemClass}>
              <ExternalLink className="h-4 w-4 text-muted" strokeWidth={2} aria-hidden />
              View Store
            </Link>
          </div>
          <form action={adminLogout} className="border-t border-border pt-1.5">
            <button type="submit" className={cx(itemClass, "text-danger hover:bg-danger/5 focus-visible:bg-danger/5")}>
              <LogOut className="h-4 w-4" strokeWidth={2} aria-hidden />
              Logout
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
