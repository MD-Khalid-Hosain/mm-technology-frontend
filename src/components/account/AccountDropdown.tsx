"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, User } from "lucide-react";
import { logout } from "@/app/(store)/user/actions";
import { accountNav, initials } from "@/lib/account-nav";
import { headerIconClass, headerLinkClass } from "@/components/layout/header-link";

/** Signed-in header button with the "My Account" menu. */
export function AccountDropdown({
  name,
  rewardPoints,
  unreadNotifications,
}: {
  name: string;
  rewardPoints: number;
  unreadNotifications: number;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={`${headerLinkClass} max-w-[190px]`}
      >
        <User className={headerIconClass} strokeWidth={2} aria-hidden />
        <span className="min-w-0 text-left leading-tight">
          <span className="flex items-center gap-1 text-[15px] font-medium text-white group-hover:text-brand-orange">
            Account
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
              strokeWidth={2.5}
              aria-hidden
            />
          </span>
          <span className="block truncate text-xs text-header-sub">
            <span className="sr-only">Signed in as </span>
            {name}
          </span>
        </span>
      </button>

      <div
        id={menuId}
        className={`absolute right-0 top-full z-[60] mt-2 w-72 origin-top-right rounded-lg border border-border bg-white py-2 text-foreground shadow-xl transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-1 scale-95 opacity-0"
        }`}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 pb-3 pt-1">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
            {initials(name)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{name}</span>
            <span className="block text-xs text-muted">Reward: {rewardPoints} pts</span>
          </span>
        </div>

        <ul className="py-1.5" aria-label="My account">
          {accountNav.map(({ id, label, href, icon: Icon }) => (
            <li key={id}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2 text-sm transition-colors hover:bg-background hover:text-primary focus-visible:bg-background focus-visible:text-primary focus-visible:outline-none"
              >
                <Icon className="h-4 w-4 shrink-0 text-navy" strokeWidth={2.25} aria-hidden />
                <span className="flex-1">{label}</span>
                {id === "notifications" && (
                  <span
                    className={`min-w-6 rounded-full px-1.5 py-px text-center text-[11px] font-semibold ${
                      unreadNotifications > 0 ? "bg-brand-orange-strong text-white" : "bg-background text-muted"
                    }`}
                  >
                    {unreadNotifications}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <form action={logout} className="border-t border-border pt-1.5">
          <button
            type="submit"
            className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/5 focus-visible:bg-danger/5 focus-visible:outline-none"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
            Logout
          </button>
        </form>
      </div>
    </div>
  );
}
