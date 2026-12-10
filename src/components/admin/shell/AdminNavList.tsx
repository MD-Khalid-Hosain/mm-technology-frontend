"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAdminNavActive, visibleAdminNav, type AdminNavItem } from "@/lib/admin-nav";
import { cx } from "@/components/admin/ui/cx";

export type NavHoverHandler = (label: string | null, target?: HTMLElement) => void;

type Props = {
  /** Icon rail: labels hidden (shown as tooltips through `onHover`). */
  collapsed?: boolean;
  /** Called after a link is followed, e.g. to close the mobile drawer. */
  onNavigate?: () => void;
  onHover?: NavHoverHandler;
};

const itemBase =
  "group flex h-10 items-center gap-3 rounded-md text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold";

function NavItem({
  item,
  active,
  collapsed,
  onNavigate,
  onHover,
}: { item: AdminNavItem; active: boolean } & Props) {
  const Icon = item.icon;
  const padding = collapsed ? "justify-center px-0" : "px-3";
  const hover = onHover
    ? {
        onMouseEnter: (event: React.MouseEvent<HTMLElement>) => onHover(item.soon ? `${item.label} (soon)` : item.label, event.currentTarget),
        onMouseLeave: () => onHover(null),
      }
    : {};

  if (item.soon) {
    return (
      <span
        aria-disabled="true"
        className={cx(itemBase, padding, "cursor-not-allowed text-white/35")}
        {...hover}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
        {collapsed ? (
          <span className="sr-only">{item.label} (coming soon)</span>
        ) : (
          <>
            <span className="truncate">{item.label}</span>
            <span className="ml-auto rounded-full bg-white/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/45">
              Soon
            </span>
          </>
        )}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      onClick={onNavigate}
      onFocus={onHover ? (event) => onHover(item.label, event.currentTarget) : undefined}
      onBlur={onHover ? () => onHover(null) : undefined}
      className={cx(
        itemBase,
        padding,
        active ? "bg-primary text-white shadow-sm" : "text-white/75 hover:bg-white/8 hover:text-white",
      )}
      {...hover}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
      {collapsed ? null : <span className="truncate">{item.label}</span>}
    </Link>
  );
}

function Groups({ pathname, ...props }: Props & { pathname: string | null }) {
  return (
    <div className="space-y-5">
      {visibleAdminNav().map((group, index) => (
        <div key={group.title ?? index}>
          {group.title ? (
            props.collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-white/15" role="presentation" />
            ) : (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">{group.title}</p>
            )
          ) : null}
          <ul className="space-y-1">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavItem item={item} active={isAdminNavActive(item, pathname)} {...props} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function CurrentGroups(props: Props) {
  return <Groups pathname={usePathname()} {...props} />;
}

/** Grouped admin menu on the navy sidebar and mobile drawer. */
export function AdminNavList(props: Props) {
  return (
    <nav aria-label="Admin">
      {/* usePathname inside Suspense keeps dynamic admin routes prerenderable. */}
      <Suspense fallback={<Groups pathname={null} {...props} />}>
        <CurrentGroups {...props} />
      </Suspense>
    </nav>
  );
}
