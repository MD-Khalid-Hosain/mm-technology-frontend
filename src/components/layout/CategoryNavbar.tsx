"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { mainNavCategories } from "@/data/nav";
import { categoryMenus } from "@/data/categoryMenu";
import type { CategoryMenuItem } from "@/types/category-menu";
import { Container } from "@/components/ui/Container";

const categoryNavFont =
  'font-[family-name:var(--font-category-nav)] text-[12px] font-bold normal-case leading-none tracking-tight lg:text-[13px] min-[1280px]:text-[13px] min-[1440px]:text-sm';

const categoryLinkBase =
  "flex h-10 items-center justify-center whitespace-nowrap px-0.5 transition-colors min-[1280px]:px-0.5 min-[1440px]:px-1 2xl:px-1.5";

export function CategoryNavbar() {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const openMenu = openCategory ? categoryMenus[openCategory] : undefined;

  const pickDefaultFlyoutItem = useCallback((items: CategoryMenuItem[]) => {
    return items.find((item) => item.flyout && item.flyout.length > 0)?.id ?? null;
  }, []);

  const handleCategoryEnter = (category: string) => {
    const menu = categoryMenus[category];
    if (!menu) {
      setOpenCategory(null);
      setActiveItemId(null);
      return;
    }
    setOpenCategory(category);
    setActiveItemId(pickDefaultFlyoutItem(menu.items));
  };

  const handleNavLeave = () => {
    setOpenCategory(null);
    setActiveItemId(null);
  };

  const activeItem = openMenu?.items.find((item) => item.id === activeItemId);
  const activeFlyout = activeItem?.flyout ?? null;

  const flyoutMid = activeFlyout ? Math.ceil(activeFlyout.length / 2) : 0;
  const flyoutColA = activeFlyout?.slice(0, flyoutMid) ?? [];
  const flyoutColB = activeFlyout?.slice(flyoutMid) ?? [];

  return (
    <nav
      aria-label="Product categories"
      className="relative z-40 hidden bg-primary lg:block"
      onMouseLeave={handleNavLeave}
    >
      <Container className="min-w-0">
        <ul className="flex h-10 w-full min-w-0 flex-nowrap items-stretch justify-between">
          {mainNavCategories.map((cat) => {
            const hasMenu = Boolean(categoryMenus[cat]);
            const isOpen = openCategory === cat;

            return (
              <li
                key={cat}
                className="relative shrink-0"
                onMouseEnter={() => hasMenu && handleCategoryEnter(cat)}
              >
                <Link
                  href="#"
                  className={`${categoryNavFont} ${categoryLinkBase} text-white hover:bg-white/10 ${
                    isOpen
                      ? "border-b-[3px] border-brand-gold text-brand-gold"
                      : "border-b-[3px] border-transparent"
                  }`}
                >
                  {cat}
                </Link>

                {isOpen && openMenu && (
                  <div className="absolute left-0 top-full z-[60] min-w-max pt-px">
                    <div className="flex border border-border bg-white shadow-[0_8px_24px_rgba(9,43,80,0.12)]">
                      <ul className="w-[220px] shrink-0 border-r border-border py-1">
                        {openMenu.items.map((item) => {
                          const hasFlyout = Boolean(
                            item.flyout && item.flyout.length > 0,
                          );
                          const isActive = activeItemId === item.id;

                          return (
                            <li key={item.id}>
                              <Link
                                href={item.href}
                                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                                  isActive
                                    ? "bg-primary text-white"
                                    : "text-foreground hover:bg-primary hover:text-white"
                                }`}
                                onMouseEnter={() => setActiveItemId(item.id)}
                              >
                                <span>{item.label}</span>
                                {hasFlyout && (
                                  <ChevronRight
                                    className={`h-3.5 w-3.5 shrink-0 ${
                                      isActive ? "text-white" : "text-muted"
                                    }`}
                                    strokeWidth={2.5}
                                  />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>

                      {activeFlyout && activeFlyout.length > 0 && (
                        <div className="w-[min(420px,48vw)] px-5 py-4">
                          <div className="grid grid-cols-2 gap-x-6">
                            <FlyoutColumn links={flyoutColA} />
                            <FlyoutColumn links={flyoutColB} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </nav>
  );
}

function FlyoutColumn({
  links,
}: {
  links: { label: string; href: string }[];
}) {
  return (
    <div className="space-y-0.5">
      {links.map((link) => (
        <FlyoutLink key={link.label} {...link} />
      ))}
    </div>
  );
}

function FlyoutLink({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="block py-2 text-[13px] font-medium text-foreground transition-colors hover:text-primary"
    >
      {label}
    </Link>
  );
}