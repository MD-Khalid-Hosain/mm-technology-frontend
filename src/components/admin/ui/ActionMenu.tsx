"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { usePopover } from "./use-popover";
import { cx } from "./cx";

export type ActionMenuItem = {
  label: string;
  icon?: LucideIcon;
  /** Link target; otherwise `onSelect` runs. */
  href?: string;
  /** Open `href` in a new tab (e.g. the store page). */
  external?: boolean;
  onSelect?: () => void;
  danger?: boolean;
  disabled?: boolean;
};

const MENU_WIDTH = 192;

/**
 * Row "⋯" menu. The list is position:fixed next to the trigger so table
 * scrolling containers do not clip it; arrow keys move between items.
 */
export function ActionMenu({ label, items }: { label: string; items: ActionMenuItem[] }) {
  const { open, setOpen, close, rootRef, triggerRef, onBlur } = usePopover();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    const place = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) {
        return;
      }
      const rect = trigger.getBoundingClientRect();
      const height = menu.offsetHeight;
      const below = rect.bottom + 4;
      const top = below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 4) : below;
      const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
      setPosition({ top, left });
    };
    place();
    // A fixed menu would drift from its row on scroll: close instead.
    const onScroll = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, setOpen, triggerRef]);

  // Focus the first item once the menu is placed (it is hidden while being measured).
  const placed = position !== null;
  useEffect(() => {
    if (open && placed) {
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
    }
  }, [open, placed]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const entries = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [],
    );
    const index = entries.indexOf(document.activeElement as HTMLElement);
    const focusAt = (next: number) => entries[(next + entries.length) % entries.length]?.focus();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusAt(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusAt(entries.length - 1);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  const itemClass = (item: ActionMenuItem) =>
    cx(
      "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium outline-none transition-colors",
      item.disabled
        ? "cursor-not-allowed text-muted/60"
        : item.danger
          ? "text-danger hover:bg-danger/5 focus:bg-danger/5"
          : "text-foreground hover:bg-background focus:bg-background",
    );

  return (
    <div ref={rootRef} className="relative inline-flex" onBlur={onBlur}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setPosition(null);
          setOpen(!open);
        }}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-background hover:text-foreground aria-expanded:bg-background aria-expanded:text-foreground"
      >
        <MoreHorizontal className="h-5 w-5" strokeWidth={2.25} aria-hidden />
      </button>
      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          style={{ top: position?.top ?? 0, left: position?.left ?? 0, width: MENU_WIDTH, visibility: position ? "visible" : "hidden" }}
          className="fixed z-50 animate-drop-in rounded-lg border border-border bg-white p-1.5 shadow-xl"
        >
          {items.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                {Icon ? <Icon className={cx("h-4 w-4", item.danger ? "" : "text-muted")} strokeWidth={2} aria-hidden /> : null}
                {item.label}
              </>
            );
            return item.href && !item.disabled ? (
              <Link
                key={item.label}
                href={item.href}
                role="menuitem"
                tabIndex={-1}
                target={item.external ? "_blank" : undefined}
                onClick={() => close()}
                className={itemClass(item)}
              >
                {content}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={item.disabled || undefined}
                onClick={() => {
                  if (item.disabled) {
                    return;
                  }
                  close(true);
                  item.onSelect?.();
                }}
                className={itemClass(item)}
              >
                {content}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
