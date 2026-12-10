"use client";

import { Bell, BellOff } from "lucide-react";
import { usePopover } from "@/components/admin/ui/use-popover";

/**
 * Bell and dropdown in the top bar. Empty until the backend sends admin
 * notifications (new orders, low stock); the dashboard step (A7) wires it up.
 */
export function AdminNotifications() {
  const { open, toggle, rootRef, triggerRef, onBlur } = usePopover();

  return (
    <div ref={rootRef} className="relative" onBlur={onBlur}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="true"
        className="flex h-10 w-10 items-center justify-center rounded-md text-muted transition-colors hover:bg-background hover:text-primary"
      >
        <Bell className="h-5 w-5" strokeWidth={2} aria-hidden />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] animate-drop-in rounded-lg border border-border bg-white shadow-xl">
          <p className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">Notifications</p>
          <div className="flex flex-col items-center px-4 py-8 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background text-muted">
              <BellOff className="h-5 w-5" strokeWidth={1.75} aria-hidden />
            </span>
            <p className="mt-3 text-sm font-semibold text-foreground">You&apos;re all caught up</p>
            <p className="mt-0.5 text-xs text-muted">New orders and low-stock alerts will show here.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
