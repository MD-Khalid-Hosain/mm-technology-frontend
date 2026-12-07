"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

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
  const panelId = useId();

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
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {icon}
        {label}
      </button>
      <div
        id={panelId}
        role="region"
        aria-label={panelTitle ?? label}
        className={`absolute top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-white p-3 text-xs leading-relaxed text-foreground/85 shadow-lg transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
          align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"
        } ${open ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-1 scale-95 opacity-0"}`}
      >
        {children}
      </div>
    </div>
  );
}
