"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";
import { Button } from "./Button";
import { cx } from "./cx";

type ConfirmOptions = {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button and warning icon, for deletes. */
  danger?: boolean;
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

/**
 * `const confirm = useConfirm(); if (await confirm({...})) …` — a native
 * <dialog> opened with showModal(), so focus trapping, Escape and the
 * backdrop come from the browser.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending({ ...options, resolve });
      }),
    [],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (pending && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [pending]);

  const settle = (ok: boolean) => {
    pending?.resolve(ok);
    dialogRef.current?.close();
    setPending(null);
  };

  const Icon = pending?.danger ? AlertTriangle : HelpCircle;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="admin-confirm-title"
        aria-describedby={pending?.description ? "admin-confirm-description" : undefined}
        onCancel={(event) => {
          event.preventDefault();
          settle(false);
        }}
        onClick={(event) => {
          // A click on the backdrop lands on the <dialog> element itself.
          if (event.target === event.currentTarget) {
            settle(false);
          }
        }}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border-0 bg-white p-0 text-foreground shadow-2xl backdrop:bg-black/50 open:animate-rise-in"
      >
        {pending ? (
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span
                className={cx(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                  pending.danger ? "bg-danger/10 text-danger" : "bg-primary/10 text-primary",
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
              </span>
              <div className="min-w-0 pt-1">
                <h2 id="admin-confirm-title" className="text-base font-semibold">
                  {pending.title}
                </h2>
                {pending.description ? (
                  <div id="admin-confirm-description" className="mt-1.5 text-sm text-muted">
                    {pending.description}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => settle(false)} autoFocus>
                {pending.cancelLabel ?? "Cancel"}
              </Button>
              <Button variant={pending.danger ? "danger" : "primary"} onClick={() => settle(true)}>
                {pending.confirmLabel ?? "Confirm"}
              </Button>
            </div>
          </div>
        ) : null}
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) {
    throw new Error("useConfirm must be used inside <ConfirmProvider>.");
  }
  return confirm;
}
