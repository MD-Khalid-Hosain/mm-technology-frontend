import { formatBdt } from "@/lib/format";
import type { CartQuote } from "@/types/cart";

/** Subtotal → discounts → shipping → total, shared by the mini cart, cart page and checkout. */
export function CartTotals({
  quote,
  shippingPending = "Calculated at checkout",
  compact = false,
}: {
  quote: CartQuote;
  /** Text while no delivery method is chosen. */
  shippingPending?: string;
  compact?: boolean;
}) {
  const row = `flex items-baseline justify-between gap-3 ${compact ? "text-[13px]" : "text-sm"}`;
  const discount = (quote.promo?.discount ?? 0) + (quote.reward?.discount ?? 0);

  return (
    <dl className={compact ? "space-y-1.5" : "space-y-2.5"}>
      <div className={row}>
        <dt className="text-muted">Subtotal</dt>
        <dd className="font-medium text-foreground">{formatBdt(quote.subtotal)}</dd>
      </div>
      {compact ? (
        discount > 0 && (
          <div className={row}>
            <dt className="text-muted">Discount</dt>
            <dd className="font-medium text-success">− {formatBdt(discount)}</dd>
          </div>
        )
      ) : (
        <>
          {quote.promo && (
            <div className={row}>
              <dt className="text-muted">
                Promo <span className="font-semibold text-foreground">({quote.promo.code})</span>
              </dt>
              <dd className="font-medium text-success">− {formatBdt(quote.promo.discount)}</dd>
            </div>
          )}
          {quote.reward && (
            <div className={row}>
              <dt className="text-muted">Reward points ({quote.reward.points} pts)</dt>
              <dd className="font-medium text-success">− {formatBdt(quote.reward.discount)}</dd>
            </div>
          )}
        </>
      )}
      <div className={row}>
        <dt className="text-muted">Shipping</dt>
        <dd className={quote.shipping === null ? "text-muted" : "font-medium text-foreground"}>
          {quote.shipping === null ? shippingPending : quote.shipping === 0 ? "Free" : formatBdt(quote.shipping)}
        </dd>
      </div>
      <div className={`${row} border-t border-border ${compact ? "pt-2" : "pt-3"}`}>
        <dt className={`font-bold text-navy ${compact ? "" : "text-base"}`}>Total</dt>
        <dd className={`font-bold text-primary ${compact ? "text-[15px]" : "text-xl"}`}>{formatBdt(quote.total)}</dd>
      </div>
      {!compact && quote.savings > 0 && (
        <p className="text-right text-xs font-medium text-success">You save {formatBdt(quote.savings + discount)} on this order</p>
      )}
    </dl>
  );
}
