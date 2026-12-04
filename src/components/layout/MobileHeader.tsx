"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Search, ShoppingCart, X } from "lucide-react";
import { useMobileNav } from "@/components/layout/mobile-nav-context";
import { BRAND_LOGO_SRC } from "@/lib/brand";

const searchBtnClass =
  "flex h-10 shrink-0 items-center gap-2 rounded-none bg-primary px-4 text-xs font-bold text-white";

export function MobileHeader() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { openCategoryDrawer } = useMobileNav();

  return (
    <div className="flex flex-col gap-2.5 lg:hidden">
      <div className="relative flex h-11 items-center">
        <button
          type="button"
          aria-label="Open menu"
          className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded text-navy hover:bg-background"
          onClick={openCategoryDrawer}
        >
          <Menu className="h-6 w-6" strokeWidth={2} />
        </button>

        <Link
          href="/"
          className="absolute left-1/2 z-0 -translate-x-1/2"
          aria-label="MM Technology home"
        >
          <Image
            src={BRAND_LOGO_SRC}
            alt="MM Technology"
            width={180}
            height={52}
            priority
            className="h-8 w-auto max-w-[140px] object-contain sm:h-9 sm:max-w-[160px]"
          />
        </Link>

        <div className="z-10 ml-auto flex items-center gap-0.5">
          {searchOpen ? (
            <button
              type="button"
              aria-label="Close search"
              className="flex h-10 w-10 items-center justify-center rounded text-navy hover:bg-background"
              onClick={() => setSearchOpen(false)}
            >
              <X className="h-5 w-5" strokeWidth={2.25} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Open search"
              className="flex h-10 w-10 items-center justify-center rounded text-navy hover:bg-background"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-5 w-5" strokeWidth={2} />
            </button>
          )}
          <Link
            href="#"
            aria-label="Cart"
            className="relative flex h-10 w-10 items-center justify-center rounded text-navy hover:bg-background"
          >
            <ShoppingCart className="h-5 w-5" strokeWidth={2} />
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-orange px-1 text-[9px] font-bold leading-none text-white">
              0
            </span>
          </Link>
        </div>
      </div>

      {searchOpen && (
        <MobileSearchBar onSubmitClose={() => setSearchOpen(false)} />
      )}
    </div>
  );
}

function MobileSearchBar({
  onSubmitClose,
}: {
  onSubmitClose: () => void;
}) {
  return (
    <form
      className="flex h-10 w-full overflow-hidden rounded-md border border-border bg-white shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmitClose();
      }}
    >
      <input
        type="search"
        placeholder="Type a product, brand or model..."
        className="min-w-0 flex-1 border-0 bg-white px-3 text-sm text-foreground outline-none placeholder:text-muted"
        aria-label="Search products"
        autoFocus
      />
      <button type="submit" className={searchBtnClass} aria-label="Search">
        <Search className="h-4 w-4" strokeWidth={2.25} />
        Search
      </button>
    </form>
  );
}