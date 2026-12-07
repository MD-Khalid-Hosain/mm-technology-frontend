"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Bookmark, ChevronDown, FileDown, ImageDown, Loader2, SlidersHorizontal, type LucideIcon } from "lucide-react";

type MenuAction = {
  id: string;
  label: string;
  icon: LucideIcon;
  onSelect: () => void | Promise<void>;
};

/** "Actions" dropdown: Save Build, Download PDF, Download Image. */
export function BuildActionsMenu({
  disabled,
  onSave,
  onDownloadPdf,
  onDownloadImage,
}: {
  disabled: boolean;
  onSave: () => Promise<void>;
  onDownloadPdf: () => void;
  onDownloadImage: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const actions: MenuAction[] = [
    { id: "save", label: "Save Build", icon: Bookmark, onSelect: onSave },
    { id: "pdf", label: "Download PDF", icon: FileDown, onSelect: onDownloadPdf },
    { id: "image", label: "Download Image", icon: ImageDown, onSelect: onDownloadImage },
  ];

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

  const run = async (action: MenuAction) => {
    setBusy(action.id);
    try {
      await action.onSelect();
    } finally {
      setBusy(null);
      setOpen(false);
    }
  };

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
        disabled={disabled}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 items-center gap-2 rounded-md border border-primary bg-white px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-border disabled:text-muted sm:px-4"
      >
        <SlidersHorizontal className="h-4 w-4" strokeWidth={2.25} aria-hidden />
        Actions
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          strokeWidth={2.25}
          aria-hidden
        />
      </button>

      <ul
        id={menuId}
        aria-label="Build actions"
        className={`absolute right-0 top-full z-30 mt-1.5 w-48 origin-top-right rounded-md border border-border bg-white py-1 shadow-lg transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-1 scale-95 opacity-0"
        }`}
      >
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <li key={action.id}>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run(action)}
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-background hover:text-primary focus-visible:bg-background focus-visible:text-primary focus-visible:outline-none disabled:cursor-wait"
              >
                {busy === action.id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden />
                ) : (
                  <Icon className="h-4 w-4 text-muted" strokeWidth={2} aria-hidden />
                )}
                {action.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
