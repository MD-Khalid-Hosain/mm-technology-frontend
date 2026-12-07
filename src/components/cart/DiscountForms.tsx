"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Gift, Loader2, Tag, X } from "lucide-react";
import { formatBdt } from "@/lib/format";
import { REWARD_POINT_VALUE } from "@/lib/site";
import { shopActions, useCart } from "@/lib/shop-store";
import type { CartQuote } from "@/types/cart";

const inputClass =
  "h-10 min-w-0 flex-1 rounded-md border bg-white px-3 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:bg-background";
const applyClass =
  "flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60";

/** Green "applied" row with a remove button. */
function AppliedChip({ children, onRemove, removeLabel }: { children: ReactNode; onRemove: () => void; removeLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
      <span className="min-w-0">{children}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-success/80 transition-colors hover:bg-success/10 hover:text-success"
      >
        <X className="h-4 w-4" strokeWidth={2.5} aria-hidden />
      </button>
    </div>
  );
}

export function PromoCodeForm({ quote, loading }: { quote: CartQuote; loading: boolean }) {
  const { promoCode } = useCart();
  const id = useId();
  const [value, setValue] = useState(promoCode ?? "");
  const [submitted, setSubmitted] = useState(false);
  // The quote answers for the code in the store; show its verdict once it has arrived.
  const settled = !loading;
  const error = promoCode && settled ? quote.promoError : undefined;

  const apply = (event: FormEvent) => {
    event.preventDefault();
    const code = value.trim().toUpperCase();
    setSubmitted(true);
    shopActions.setPromoCode(code || null);
  };

  if (quote.promo && promoCode === quote.promo.code) {
    return (
      <div>
        <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
          <Tag className="h-4 w-4 text-primary" strokeWidth={2.25} aria-hidden />
          Promo Code
        </p>
        <AppliedChip
          removeLabel={`Remove promo code ${quote.promo.code}`}
          onRemove={() => {
            shopActions.setPromoCode(null);
            setValue("");
          }}
        >
          <strong>{quote.promo.code}</strong> applied · {formatBdt(quote.promo.discount)} off
          <span className="block text-xs text-success/80">{quote.promo.label}</span>
        </AppliedChip>
      </div>
    );
  }

  return (
    <form onSubmit={apply} noValidate>
      <label htmlFor={`${id}-promo`} className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
        <Tag className="h-4 w-4 text-primary" strokeWidth={2.25} aria-hidden />
        Promo Code
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-promo`}
          value={value}
          onChange={(event) => setValue(event.target.value.toUpperCase())}
          placeholder="Enter promo code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-promo-error` : undefined}
          className={`${inputClass} uppercase placeholder:normal-case ${error ? "border-danger" : "border-border"}`}
        />
        <button type="submit" disabled={!value.trim() || (loading && submitted)} className={applyClass}>
          {loading && submitted && promoCode ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          Apply
        </button>
      </div>
      {error && (
        <p id={`${id}-promo-error`} className="mt-1.5 text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function RewardPointsForm({ quote, loading, loginNext }: { quote: CartQuote; loading: boolean; loginNext: string }) {
  const { rewardPoints } = useCart();
  const id = useId();
  const [value, setValue] = useState(rewardPoints ? String(rewardPoints) : "");
  const [submitted, setSubmitted] = useState(false);
  const available = quote.availablePoints;
  const error = rewardPoints > 0 && !loading ? quote.rewardError : undefined;

  const label = (
    <span className="flex items-center gap-1.5 text-sm font-semibold">
      <Gift className="h-4 w-4 text-primary" strokeWidth={2.25} aria-hidden />
      Reward Points
    </span>
  );

  if (available === null) {
    return (
      <div>
        {label}
        <p className="mt-1.5 text-[13px] text-muted">
          <Link href={`/login?next=${encodeURIComponent(loginNext)}`} className="font-semibold text-primary hover:underline">
            Log in
          </Link>{" "}
          to use your reward points.
        </p>
      </div>
    );
  }

  if (quote.reward && rewardPoints > 0) {
    return (
      <div>
        <p className="mb-1.5">{label}</p>
        <AppliedChip
          removeLabel="Stop using reward points"
          onRemove={() => {
            shopActions.setRewardPoints(0);
            setValue("");
          }}
        >
          <strong>{quote.reward.points} points</strong> applied · {formatBdt(quote.reward.discount)} off
        </AppliedChip>
      </div>
    );
  }

  const apply = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    shopActions.setRewardPoints(Number(value));
  };

  return (
    <form onSubmit={apply} noValidate>
      <label htmlFor={`${id}-points`} className="mb-1.5 block">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-points`}
          type="number"
          inputMode="numeric"
          min={1}
          max={available}
          value={value}
          disabled={available === 0}
          onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))}
          placeholder={available === 0 ? "No points yet" : "Points to use"}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-points-help`}
          className={`${inputClass} ${error ? "border-danger" : "border-border"} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
        />
        <button type="submit" disabled={available === 0 || !Number(value) || (loading && submitted)} className={applyClass}>
          {loading && submitted && rewardPoints > 0 ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          Apply
        </button>
      </div>
      <p id={`${id}-points-help`} className={`mt-1.5 text-xs ${error ? "font-medium text-danger" : "text-muted"}`} role={error ? "alert" : undefined}>
        {error ??
          (available === 0
            ? "You'll earn points on eligible purchases."
            : `You have ${available} points (worth ${formatBdt(available * REWARD_POINT_VALUE)}).`)}
      </p>
    </form>
  );
}
