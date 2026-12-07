"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

export type ProductTab = { id: string; label: string };

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Smoothly scrolls to an in-page section (instant with reduced motion), then
 * moves focus there for keyboard users and records the hash. The section's
 * `scroll-margin-top` keeps it clear of the sticky header and tab bar.
 */
function scrollToSection(event: MouseEvent<HTMLAnchorElement>, id: string): boolean {
  const section = document.getElementById(id);
  if (!section || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) {
    return false;
  }
  event.preventDefault();
  section.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  section.focus({ preventScroll: true });
  window.history.replaceState(window.history.state, "", `#${id}`);
  return true;
}

/** In-page link with smooth scrolling (e.g. "0 Reviews" next to the rating). */
export function SectionLink({
  sectionId,
  className,
  children,
}: {
  sectionId: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a href={`#${sectionId}`} onClick={(event) => scrollToSection(event, sectionId)} className={className}>
      {children}
    </a>
  );
}

/**
 * Sticky in-page tabs for the product detail sections. Each tab is a link to
 * its section (works without JS); the active tab follows the scroll position.
 * Sections must render in the same order as `tabs`.
 */
export function ProductTabs({ tabs }: { tabs: ProductTab[] }) {
  const [activeId, setActiveId] = useState(tabs[0]?.id);
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  /** Tab clicked last; holds the highlight while its smooth scroll runs. */
  const targetRef = useRef<string | null>(null);
  const releaseTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let frame = 0;
    // Active = last section whose top has passed the bottom of the sticky tab bar.
    const update = () => {
      frame = 0;
      if (targetRef.current) {
        return;
      }
      const line = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let current = tabs[0]?.id;
      for (const tab of tabs) {
        const section = document.getElementById(tab.id);
        if (section && section.getBoundingClientRect().top <= line) {
          current = tab.id;
        }
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onScrollEnd = () => {
      targetRef.current = null;
      window.clearTimeout(releaseTimer.current);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("scrollend", onScrollEnd);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(releaseTimer.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
    };
  }, [tabs]);

  // Keep the active tab visible when the bar scrolls horizontally (phones).
  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !link) {
      return;
    }
    const overflowLeft = link.offsetLeft < list.scrollLeft;
    const overflowRight = link.offsetLeft + link.offsetWidth > list.scrollLeft + list.clientWidth;
    if (overflowLeft || overflowRight) {
      list.scrollTo({
        left: link.offsetLeft - 16,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  }, [activeId]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!scrollToSection(event, id)) {
      return;
    }
    targetRef.current = id;
    setActiveId(id);
    // Fallback release for browsers without the `scrollend` event.
    window.clearTimeout(releaseTimer.current);
    releaseTimer.current = window.setTimeout(() => {
      targetRef.current = null;
    }, 1200);
  };

  return (
    <nav
      ref={navRef}
      aria-label="Product details"
      className="sticky top-16 z-20 rounded-t-md border-b border-border bg-white xl:top-[108px]"
    >
      <ul ref={listRef} className="relative flex overflow-x-auto px-2 [scrollbar-width:none] md:px-3 [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <li key={tab.id} className="shrink-0">
              <a
                href={`#${tab.id}`}
                onClick={(event) => handleClick(event, tab.id)}
                aria-current={active ? "location" : undefined}
                className={`block border-b-2 px-3 py-3 text-sm font-medium transition-colors md:px-4 ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-primary"
                }`}
              >
                {tab.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
