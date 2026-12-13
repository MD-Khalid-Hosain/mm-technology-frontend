"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Category } from "@/types/category";
import { Container } from "@/components/ui/Container";
import { categoryHref } from "@/lib/catalog";

/* Brand spec: Segoe UI, Bold, 14px. Shown from xl (1280px). White bar, black names. */
const topLinkClass =
  "flex h-10 items-center justify-center whitespace-nowrap border-b-[3px] px-0.5 pt-[3px] font-nav text-sm font-bold leading-none tracking-tight transition-colors hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary 2xl:px-1.5";

const panelClass =
  "rounded-b-md border border-border bg-white shadow-[0_8px_24px_rgba(9,43,80,0.14)]";

/** Items per column before a menu level wraps into another column. */
const MAX_ROWS = 9;
/**
 * Delay before hovering a sibling replaces the open flyout, so the pointer
 * can cross other items on its way into the flyout without it switching.
 */
const HOVER_INTENT_MS = 160;
/** Minimum gap kept between a menu panel and the viewport edge. */
const VIEWPORT_GUTTER = 8;

type Side = "left" | "right";

const hasChildren = (category: Category) => Boolean(category.children?.length);
const canHover = (pointerType: string) => pointerType === "mouse" || pointerType === "pen";

/** Shared state for every level of the open mega menu. */
type MenuControls = {
  /** Slug of the expanded item at each depth below the top bar. */
  activePath: string[];
  hover: (depth: number, item: Category) => void;
  cancelHover: () => void;
  activate: (depth: number, item: Category) => void;
  setPointerType: (pointerType: string) => void;
  isTouch: () => boolean;
};

/**
 * Desktop mega menu. Renders the category tree to any depth: each level is a
 * column-wrapped list, and an item with children opens its own flyout panel
 * beside it (flipping to the left when it would leave the viewport).
 */
export function CategoryNavbar({ categories }: { categories: Category[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [activePath, setActivePath] = useState<string[]>([]);
  const navRef = useRef<HTMLElement>(null);
  const pointerTypeRef = useRef<string>("mouse");
  const hoverTimerRef = useRef<number | undefined>(undefined);

  const cancelHover = () => window.clearTimeout(hoverTimerRef.current);

  const close = () => {
    cancelHover();
    setOpenSlug(null);
    setActivePath([]);
  };

  const open = (category: Category) => {
    cancelHover();
    if (!hasChildren(category)) {
      setOpenSlug(null);
      setActivePath([]);
      return;
    }
    if (openSlug !== category.slug) {
      setOpenSlug(category.slug);
      setActivePath([]);
    }
  };

  /** Expand `item` at `depth` (a leaf just collapses its open siblings). */
  const activate = (depth: number, item: Category) => {
    cancelHover();
    const isParent = hasChildren(item);
    setActivePath((path) => {
      if (isParent) {
        return path[depth] === item.slug ? path : [...path.slice(0, depth), item.slug];
      }
      return path.length > depth ? path.slice(0, depth) : path;
    });
  };

  const hover = (depth: number, item: Category) => {
    cancelHover();
    const current = activePath[depth];
    if (current === item.slug) {
      return;
    }
    if (current === undefined) {
      // Nothing open at this level yet: respond immediately.
      activate(depth, item);
      return;
    }
    hoverTimerRef.current = window.setTimeout(() => activate(depth, item), HOVER_INTENT_MS);
  };

  const menu: MenuControls = {
    activePath,
    hover,
    cancelHover,
    activate,
    setPointerType: (pointerType) => {
      pointerTypeRef.current = pointerType;
    },
    isTouch: () => pointerTypeRef.current === "touch",
  };

  // Tap / click outside closes (touch screens never fire pointerleave on the nav).
  useEffect(() => {
    if (!openSlug) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        window.clearTimeout(hoverTimerRef.current);
        setOpenSlug(null);
        setActivePath([]);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openSlug]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && openSlug) {
      const trigger = navRef.current?.querySelector<HTMLElement>(`[data-trigger="${openSlug}"]`);
      close();
      trigger?.focus();
    }
  };

  return (
    <nav
      ref={navRef}
      aria-label="Product categories"
      className="relative z-40 hidden bg-white xl:block"
      onPointerLeave={(event) => {
        if (canHover(event.pointerType)) {
          close();
        }
      }}
      onKeyDown={onKeyDown}
    >
      <Container className="min-w-0">
        <ul className="flex h-10 w-full min-w-0 flex-nowrap items-stretch justify-between">
          {categories.map((category, index) => {
            const hasMenu = hasChildren(category);
            const isOpen = openSlug === category.slug;
            const alignRight = index >= categories.length / 2;

            return (
              <li
                key={category.slug}
                className="relative shrink-0"
                onPointerEnter={(event) => {
                  if (canHover(event.pointerType)) {
                    open(category);
                  }
                }}
                onFocus={(event) => {
                  // Keyboard focus opens the menu; pointer focus is handled by hover/tap.
                  if ((event.target as HTMLElement).matches(":focus-visible")) {
                    open(category);
                  }
                }}
                onBlur={(event) => {
                  if (isOpen && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    close();
                  }
                }}
              >
                <Link
                  href={categoryHref(category)}
                  data-trigger={category.slug}
                  aria-haspopup={hasMenu ? "true" : undefined}
                  aria-expanded={hasMenu ? isOpen : undefined}
                  onPointerDown={(event) => menu.setPointerType(event.pointerType)}
                  onClick={(event) => {
                    // Touch: first tap opens the menu, second tap follows the link.
                    if (hasMenu && menu.isTouch() && !isOpen) {
                      event.preventDefault();
                      open(category);
                    }
                  }}
                  className={`${topLinkClass} ${
                    isOpen ? "border-primary text-primary" : "border-transparent text-black"
                  }`}
                >
                  {category.name}
                </Link>

                {isOpen && category.children && (
                  <RootPanel alignRight={alignRight}>
                    <MenuList items={category.children} depth={0} label={category.name} menu={menu} />
                  </RootPanel>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </nav>
  );
}

/** First panel under the top bar; nudged sideways to stay inside the viewport. */
function RootPanel({ alignRight, children }: { alignRight: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    let dx = 0;
    if (rect.right > viewportWidth - VIEWPORT_GUTTER) {
      dx = viewportWidth - VIEWPORT_GUTTER - rect.right;
    }
    if (rect.left + dx < VIEWPORT_GUTTER) {
      dx = VIEWPORT_GUTTER - rect.left;
    }
    el.style.translate = dx ? `${dx}px 0` : "";
  }, []);

  return (
    <div
      ref={ref}
      className={`absolute top-full z-[60] w-max animate-drop-in pt-px motion-reduce:animate-none ${
        alignRight ? "right-0" : "left-0"
      }`}
    >
      {/* data-side: the direction its flyouts open first. */}
      <div data-side={alignRight ? "left" : "right"} className={`relative ${panelClass}`}>
        {children}
      </div>
    </div>
  );
}

/** One menu level, laid out top-to-bottom in up to MAX_ROWS rows per column. */
function MenuList({
  items,
  depth,
  label,
  menu,
}: {
  items: Category[];
  depth: number;
  label: string;
  menu: MenuControls;
}) {
  const columns = Math.ceil(items.length / MAX_ROWS);
  const rows = Math.ceil(items.length / columns);

  return (
    <ul
      aria-label={label}
      className="grid auto-cols-[minmax(10.5rem,max-content)] grid-flow-col gap-x-1 p-1.5"
      style={{ gridTemplateRows: `repeat(${rows}, auto)` }}
    >
      {items.map((item) => (
        <MenuItem key={item.slug} item={item} depth={depth} menu={menu} />
      ))}
    </ul>
  );
}

function MenuItem({ item, depth, menu }: { item: Category; depth: number; menu: MenuControls }) {
  const isParent = hasChildren(item);
  const isOpen = isParent && menu.activePath[depth] === item.slug;

  return (
    // Static <li>: the flyout positions against the panel, not the row.
    <li
      onPointerEnter={(event) => {
        if (canHover(event.pointerType)) {
          menu.hover(depth, item);
        }
      }}
      onPointerLeave={menu.cancelHover}
    >
      <Link
        href={categoryHref(item)}
        aria-expanded={isParent ? isOpen : undefined}
        onPointerDown={(event) => menu.setPointerType(event.pointerType)}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) {
            menu.activate(depth, item);
          }
        }}
        onClick={(event) => {
          // Touch: first tap opens the sub-menu, second tap follows the link.
          if (isParent && !isOpen && menu.isTouch()) {
            event.preventDefault();
            menu.activate(depth, item);
          }
        }}
        className={`flex items-center justify-between gap-5 rounded-sm px-3 py-2 font-nav text-sm font-semibold leading-5 transition-colors ${
          isOpen
            ? "bg-primary text-white"
            : "text-foreground hover:bg-background hover:text-primary focus-visible:bg-background focus-visible:text-primary"
        }`}
      >
        <span className="whitespace-nowrap">{item.name}</span>
        {isParent && (
          <ChevronRight
            className={`h-3.5 w-3.5 shrink-0 ${isOpen ? "text-white" : "text-foreground/60"}`}
            strokeWidth={2.5}
            aria-hidden
          />
        )}
      </Link>

      {isOpen && item.children && (
        <Flyout>
          <MenuList items={item.children} depth={depth + 1} label={item.name} menu={menu} />
        </Flyout>
      )}
    </li>
  );
}

/**
 * Sub-menu panel beside its parent panel, top-aligned with it. Its border sits
 * on the parent's border because left/right: 100% is measured from the
 * parent's padding box. Opens in the same direction as its parent and flips
 * when that would leave the viewport.
 */
function Flyout({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const place = (side: Side) => {
      el.dataset.side = side;
      el.style.left = side === "right" ? "100%" : "auto";
      el.style.right = side === "left" ? "100%" : "auto";
    };
    const parentSide = el.parentElement?.closest<HTMLElement>("[data-side]")?.dataset.side;
    const preferred: Side = parentSide === "left" ? "left" : "right";
    place(preferred);

    const rect = el.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    if (preferred === "right" && rect.right > viewportWidth - VIEWPORT_GUTTER) {
      place("left");
    } else if (preferred === "left" && rect.left < VIEWPORT_GUTTER) {
      place("right");
    }
  }, []);

  return (
    <div
      ref={ref}
      className={`absolute -top-px z-10 w-max animate-fade-in motion-reduce:animate-none ${panelClass}`}
    >
      {children}
    </div>
  );
}
