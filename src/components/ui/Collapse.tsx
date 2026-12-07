import type { ReactNode } from "react";

/**
 * Smooth height transition for accordions and disclosures (opening and
 * closing). Animates grid rows 0fr ↔ 1fr, so no measuring is needed; while
 * closed the content is `invisible`, which also removes it from the tab order
 * and the accessibility tree. Put padding on children, not on this component.
 */
export function Collapse({
  open,
  id,
  children,
  className = "",
}: {
  open: boolean;
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      id={id}
      className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none ${
        open ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"
      } ${className}`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
