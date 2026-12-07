"use client";

import type { ReactNode } from "react";
import type { Category } from "@/types/category";
import { MobileNavProvider } from "@/components/layout/mobile-nav-context";
import { MobileCategoryDrawer } from "@/components/layout/MobileCategoryDrawer";
import { MobileQuickMenuDrawer } from "@/components/layout/MobileQuickMenuDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export function MobileNavShell({
  categories,
  children,
}: {
  categories: Category[];
  children: ReactNode;
}) {
  return (
    <MobileNavProvider>
      {children}
      <MobileCategoryDrawer categories={categories} />
      <MobileQuickMenuDrawer />
      <MobileBottomNav />
    </MobileNavProvider>
  );
}
