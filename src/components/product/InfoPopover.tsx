"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Gap kept between the panel and the screen edges. */
const EDGE = 16;

/** Small click-to-open info panel (Disclaimer, payment methods, EMI). */
export function InfoPopover({
  label,
  icon,
  children,
  triggerClassName,
  panelTitle,
  align = "left",
}: {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
  triggerClassName: string;
  /** Accessible name of the panel; defaults to `label`. */
  panelTitle?: string;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Left edge of the open panel relative to the trigger, moved so it stays on screen (phones).
  const [left, setLeft] = useState<number | null>(null);
  // Screen width taken before opening: once the panel shows, a phone may widen the page to fit it.
  const viewportWidth = useRef(0);
  const panelId = useId();

  useLayoutEffect(() => {
    const root = rootRef.current?.getBoundingClientRect();
    const width = panelRef.current?.offsetWidth ?? 0;
    if (!open || !root || !width) {
      return;
    }
    const natural = align === "right" ? root.right - width : root.left;
    const clamped = Math.max(EDGE, Math.min(natural, viewportWidth.current - EDGE - width));
    setLeft(clamped - root.left);
  }, [open, align]);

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
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          viewportWidth.current = document.documentElement.clientWidth;
          setOpen((value) => !value);
        }}
        className={triggerClassName}
      >
        {icon}
        {label}
      </button>
      {/* Closed = display: none (so it never widens the page); the fade/scale still runs
          through transition-discrete and the starting: styles. */}
      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-label={panelTitle ?? label}
        style={open && left !== null ? { left, right: "auto" } : undefined}
        className={`absolute top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-white p-3 text-xs leading-relaxed text-foreground/85 shadow-lg transition-[opacity,translate,scale,display] transition-discrete duration-200 ease-out motion-reduce:transition-none ${
          align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"
        } ${open ? "block translate-y-0 scale-100 opacity-100 starting:-translate-y-1 starting:scale-95 starting:opacity-0" : "hidden -translate-y-1 scale-95 opacity-0"}`}
      >
        {children}
      </div>
    </div>
  );
}
