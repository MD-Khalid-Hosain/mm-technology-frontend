"use client";

import type { ReactNode } from "react";
import { ConfirmProvider } from "@/components/admin/ui/ConfirmDialog";
import { ToastProvider } from "@/components/admin/ui/Toast";

/** Client context every admin page can use: toasts and confirm dialogs. */
export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>{children}</ConfirmProvider>
    </ToastProvider>
  );
}
