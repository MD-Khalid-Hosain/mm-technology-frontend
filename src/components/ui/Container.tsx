import type { ReactNode } from "react";

/** Page content width and gutters (exported for elements that cannot be a div). */
export const containerClass = "mx-auto w-full max-w-[1320px] px-3 md:px-4";

type ContainerProps = {
  children: ReactNode;
  className?: string;
};

export function Container({ children, className = "" }: ContainerProps) {
  return <div className={`${containerClass} ${className}`}>{children}</div>;
}
