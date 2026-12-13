"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Search, ShoppingCart, X } from "lucide-react";
import { useMobileNav } from "@/components/layout/mobile-nav-context";
import { SearchForm } from "@/components/layout/SearchForm";
import { ShopCountBadge } from "@/components/product/ShopButtons";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";

const iconButton =
  "relative flex h-10 w-10 items-center justify-center rounded text-white hover:bg-white/10";

export function MobileHeader() {
  const [searchRequested, setSearchRequested] = useState(false);
  const { categoryDrawerOpen, menuDrawerOpen, openCategoryDrawer } = useMobileNav();
  // Drawers are positioned under the 64px header, so search collapses while one is open.
  const searchOpen = searchRequested && !categoryDrawerOpen && !menuDrawerOpen;

  return (
    <div className="flex flex-col gap-2.5 xl:hidden">
      <div className="relative flex h-11 items-center">
        <button
          type="button"
          aria-label="Open categories menu"
          aria-expanded={categoryDrawerOpen}
          className={`z-10 ${iconButton}`}
          onClick={openCategoryDrawer}
        >
          <Menu className="h-6 w-6" strokeWidth={2} aria-hidden />
        </button>

        <Link
          href="/"
          className="absolute left-1/2 z-0 -translate-x-1/2"
          aria-label="MM Technology home"
        >
          <Image
            src={BRAND_LOGO_SRC}
            alt="MM Technology"
            width={BRAND_LOGO_WIDTH}
            height={BRAND_LOGO_HEIGHT}
            loading="eager"
            sizes="180px"
            className="h-9 w-auto max-w-[160px] object-contain sm:h-10 sm:max-w-[180px]"
          />
        </Link>

        <div className="z-10 ml-auto flex items-center gap-0.5">
          <button
            type="button"
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            className={iconButton}
            onClick={() => setSearchRequested(!searchOpen)}
          >
            {searchOpen ? (
              <X className="h-5 w-5" strokeWidth={2.25} aria-hidden />
            ) : (
              <Search className="h-5 w-5" strokeWidth={2} aria-hidden />
            )}
          </button>
          <Link href="/cart" aria-label="Cart" className={iconButton}>
            <ShoppingCart className="h-5 w-5" strokeWidth={2} aria-hidden />
            <ShopCountBadge kind="cart" className="right-0.5 top-0.5" />
          </Link>
        </div>
      </div>

      {searchOpen && (
        <SearchForm
          variant="icon"
          autoFocus
          className="animate-drop-in shadow-sm motion-reduce:animate-none"
          onSubmitted={() => setSearchRequested(false)}
        />
      )}
    </div>
  );
}
