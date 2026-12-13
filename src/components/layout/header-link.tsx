/*
 * Two-line links in the desktop store header: an orange icon, a white title
 * and a grey subtitle ("Offers · Latest Offers"). Plain module so both server
 * and client components (the account dropdown) can use it.
 */

export const headerLinkClass =
  "group flex shrink-0 items-center gap-2.5 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const headerIconClass = "h-6 w-6 shrink-0 text-brand-orange";

export function HeaderLinkText({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <span className="leading-tight">
      <span className="block whitespace-nowrap text-[15px] font-medium text-white transition-colors group-hover:text-brand-orange">
        {title}
      </span>
      <span className="block whitespace-nowrap text-xs text-header-sub">{subtitle}</span>
    </span>
  );
}
