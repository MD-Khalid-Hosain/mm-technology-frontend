"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cx } from "./cx";

type ToastTone = "success" | "error" | "info";
type ToastItem = { id: number; tone: ToastTone; title: string; description?: string };
type ToastInput = Omit<ToastItem, "id" | "tone"> & { tone?: ToastTone };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

const toneStyle: Record<ToastTone, { icon: typeof Info; className: string }> = {
  success: { icon: CheckCircle2, className: "text-success" },
  error: { icon: AlertCircle, className: "text-danger" },
  info: { icon: Info, className: "text-primary" },
};

const DURATION_MS = 4500;

/** Bottom-right notices after an admin action ("Product saved"). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    ({ tone = "success", ...toast }: ToastInput) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { id, tone, ...toast }]);
      window.setTimeout(() => dismiss(id), DURATION_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const { icon: Icon, className } = toneStyle[toast.tone];
          return (
            <div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm animate-rise-in items-start gap-3 rounded-lg border border-border bg-white p-3.5 shadow-xl sm:w-96"
            >
              <Icon className={cx("mt-px h-5 w-5 shrink-0", className)} strokeWidth={2} aria-hidden />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-foreground">{toast.title}</p>
                {toast.description ? <p className="mt-0.5 text-muted">{toast.description}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted transition-colors hover:bg-background hover:text-foreground"
              >
                <X className="h-4 w-4" strokeWidth={2.25} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) {
    throw new Error("useToast must be used inside <ToastProvider>.");
  }
  return useMemo(
    () => ({
      show,
      success: (title: string, description?: string) => show({ tone: "success", title, description }),
      error: (title: string, description?: string) => show({ tone: "error", title, description }),
      info: (title: string, description?: string) => show({ tone: "info", title, description }),
    }),
    [show],
  );
}
