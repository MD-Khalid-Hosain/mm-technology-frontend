import { stockLabels } from "@/lib/catalog";
import type { StockStatus } from "@/types/product";

const tone: Record<StockStatus, string> = {
  in_stock: "text-success",
  out_of_stock: "text-danger",
  pre_order: "text-primary",
  upcoming: "text-muted",
};

const dot: Record<StockStatus, string> = {
  in_stock: "bg-success",
  out_of_stock: "bg-danger",
  pre_order: "bg-primary",
  upcoming: "bg-muted",
};

export function StockStatusLabel({
  status,
  className = "",
}: {
  status: StockStatus;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium ${tone[status]} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status]}`} aria-hidden />
      {stockLabels[status]}
    </span>
  );
}
