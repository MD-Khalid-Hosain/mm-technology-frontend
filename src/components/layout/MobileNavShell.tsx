"use client";

import type { ReactNode } from "react";
import { MobileNavProvider } from "@/components/layout/mobile-nav-context";
import { MobileCategoryDrawer } from "@/components/layout/MobileCategoryDrawer";
import { MobileQuickMenuDrawer } from "@/components/layout/MobileQuickMenuDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export function MobileNavShell({ children }: { children: ReactNode }) {
  return (
    <MobileNavProvider>
      {children}
      <MobileCategoryDrawer />
      <MobileQuickMenuDrawer />
      <MobileBottomNav />
    </MobileNavProvider>
  );
}