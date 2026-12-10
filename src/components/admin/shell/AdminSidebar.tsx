"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ExternalLink, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cx } from "@/components/admin/ui/cx";
import { AdminLogo, AdminLogoMark } from "./AdminLogo";
import { AdminNavList, type NavHoverHandler } from "./AdminNavList";
import { useSidebarCollapsed } from "./use-sidebar-state";

type Tip = { label: string; top: number; left: number };

/**
 * Desktop navy sidebar (lg and up). Collapses to an icon rail, remembered per
 * browser; in the rail, labels appear as tooltips. The tooltip is
 * position:fixed so the scrolling menu does not clip it.
 */
export function AdminSidebar() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  // Animate the width only after a click, not when the stored state is applied on load.
  const [animate, setAnimate] = useState(false);
  const [tip, setTip] = useState<Tip | null>(null);

  const onHover = useCallback<NavHoverHandler>((label, target) => {
    if (!label || !target) {
      setTip(null);
      return;
    }
    const rect = target.getBoundingClientRect();
    setTip({ label, top: rect.top + rect.height / 2, left: rect.right + 10 });
  }, []);

  const toggle = () => {
    setAnimate(true);
    setTip(null);
    setCollapsed(!collapsed);
  };

  const hoverProps = collapsed ? { onHover } : {};
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside
      className={cx(
        "sticky top-0 hidden h-dvh shrink-0 flex-col bg-navy py-4 lg:flex",
        collapsed ? "w-[72px] px-3" : "w-64 px-4",
        animate && "transition-[width,padding] duration-200 ease-out motion-reduce:transition-none",
      )}
    >
      <Link
        href="/admin"
        aria-label="Admin dashboard"
        className={cx(
          "flex h-12 shrink-0 items-center justify-center rounded-lg bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold",
          collapsed ? "px-0" : "px-3",
        )}
      >
        {collapsed ? <AdminLogoMark /> : <AdminLogo className="h-9 w-auto object-contain" />}
      </Link>

      <div className="-mx-2 mt-6 flex-1 overflow-y-auto overscroll-contain px-2 pb-4 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin]">
        <AdminNavList collapsed={collapsed} {...hoverProps} />
      </div>

      <div className="shrink-0 space-y-1 border-t border-white/10 pt-3">
        <Link
          href="/"
          target="_blank"
          aria-label={collapsed ? "View store (opens in a new tab)" : undefined}
          onMouseEnter={collapsed ? (event) => onHover("View Store", event.currentTarget) : undefined}
          onMouseLeave={collapsed ? () => onHover(null) : undefined}
          className={cx(
            "flex h-10 items-center gap-3 rounded-md text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold",
            collapsed ? "justify-center" : "px-3",
          )}
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
          {collapsed ? null : "View Store"}
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          onMouseEnter={collapsed ? (event) => onHover("Expand sidebar", event.currentTarget) : undefined}
          onMouseLeave={collapsed ? () => onHover(null) : undefined}
          className={cx(
            "flex h-10 w-full items-center gap-3 rounded-md text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold",
            collapsed ? "justify-center" : "px-3",
          )}
        >
          <ToggleIcon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
          {collapsed ? null : "Collapse"}
        </button>
      </div>

      {collapsed && tip ? (
        <span
          role="tooltip"
          className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-white shadow-lg animate-fade-in"
          style={{ top: tip.top, left: tip.left }}
        >
          {tip.label}
        </span>
      ) : null}
    </aside>
  );
}
