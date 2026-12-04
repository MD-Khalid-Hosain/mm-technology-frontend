"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type MobileNavContextValue = {
  categoryDrawerOpen: boolean;
  openCategoryDrawer: () => void;
  closeCategoryDrawer: () => void;

  menuDrawerOpen: boolean;
  openMenuDrawer: () => void;
  closeMenuDrawer: () => void;
  toggleMenuDrawer: () => void;
};

const MobileNavContext = createContext<MobileNavContextValue | null>(null);

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);

  const closeMenuDrawer = useCallback(() => setMenuDrawerOpen(false), []);

  const openCategoryDrawer = useCallback(() => {
    setMenuDrawerOpen(false);
    setCategoryDrawerOpen(true);
  }, []);

  const closeCategoryDrawer = useCallback(() => setCategoryDrawerOpen(false), []);

  const openMenuDrawer = useCallback(() => {
    setCategoryDrawerOpen(false);
    setMenuDrawerOpen(true);
  }, []);

  const toggleMenuDrawer = useCallback(() => {
    setCategoryDrawerOpen(false);
    setMenuDrawerOpen((v) => !v);
  }, []);

  const anyDrawerOpen = categoryDrawerOpen || menuDrawerOpen;

  useEffect(() => {
    if (anyDrawerOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
    document.body.style.overflow = "";
  }, [anyDrawerOpen]);

  const value = useMemo(
    () => ({
      categoryDrawerOpen,
      openCategoryDrawer,
      closeCategoryDrawer,
      menuDrawerOpen,
      openMenuDrawer,
      closeMenuDrawer,
      toggleMenuDrawer,
    }),
    [
      categoryDrawerOpen,
      openCategoryDrawer,
      closeCategoryDrawer,
      menuDrawerOpen,
      openMenuDrawer,
      closeMenuDrawer,
      toggleMenuDrawer,
    ],
  );

  return (
    <MobileNavContext.Provider value={value}>{children}</MobileNavContext.Provider>
  );
}

export function useMobileNav() {
  const ctx = useContext(MobileNavContext);
  if (!ctx) {
    throw new Error("useMobileNav must be used within MobileNavProvider");
  }
  return ctx;
}