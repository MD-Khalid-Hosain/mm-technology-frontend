"use client";

import { useActionState, useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Banknote, CreditCard, Loader2, Lock, MapPin, NotebookPen, ShoppingBag, Truck } from "lucide-react";
import { placeOrderAction } from "@/app/(store)/checkout/actions";
import { FormAlert, TextField } from "@/components/auth/AuthFields";
import { CartTotals } from "@/components/cart/CartTotals";
import { useIsClient } from "@/components/cart/CartView";
import { PromoCodeForm, RewardPointsForm } from "@/components/cart/DiscountForms";
import { ProductImage } from "@/components/product/ProductImage";
import { formatBdt } from "@/lib/format";
import { shopActions, useCart, useShop } from "@/lib/shop-store";
import { clearQuoteCache, useCartQuote } from "@/lib/use-cart-quote";
import type { DeliveryAddress } from "@/types/account";
import type { Customer } from "@/types/auth";
import type { CheckoutField, CheckoutState, PaymentMethod, ShippingMethod } from "@/types/cart";

const FIELD_ORDER: CheckoutField[] = ["name", "phone", "district", "area", "address", "shippingMethod", "paymentMethod", "terms"];
const paymentIcons: Record<string, typeof Banknote> = { cod: Banknote, online: CreditCard };

export function CheckoutForm({
  customer,
  savedAddress,
  shippingMethods,
  paymentMethods,
}: {
  customer: Customer;
  savedAddress: DeliveryAddress | null;
  shippingMethods: ShippingMethod[];
  paymentMethods: PaymentMethod[];
}) {
  const router = useRouter();
  const isClient = useIsClient();
  const id = useId();
  const { cartCount } = useShop();
  const { items, promoCode, rewardPoints } = useCart();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrderAction, {});
  const [shippingMethod, setShippingMethod] = useState(state.values?.shippingMethod || shippingMethods[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState(state.values?.paymentMethod || paymentMethods[0]?.id || "");
  const { quote, loading, error: quoteError, retry } = useCartQuote({ shippingMethod });
  const errors = state.fieldErrors ?? {};
  const initial = state.values ?? savedAddress ?? undefined;

  // Order placed: empty the cart, then go to the confirmation (or the payment gateway).
  useEffect(() => {
    if (!state.orderNumber) {
      return;
    }
    shopActions.clearCart();
    clearQuoteCache();
    if (state.paymentUrl) {
      window.location.assign(state.paymentUrl);
    } else {
      router.replace(`/checkout/success/${encodeURIComponent(state.orderNumber)}`);
    }
  }, [state, router]);

  useEffect(() => {
    const first = FIELD_ORDER.find((field) => state.fieldErrors?.[field]);
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
    }
  }, [state, id]);

  if (state.orderNumber) {
    return <p className="rounded-lg border border-border bg-white px-6 py-12 text-center text-sm text-muted" role="status">Order placed. Taking you to your confirmation…</p>;
  }

  if (!isClient || (cartCount > 0 && !quote && !quoteError)) {
    return <CheckoutSkeleton />;
  }

  if (cartCount === 0 || !quote || quote.lines.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-lg border border-border bg-white px-6 py-14 text-center shadow-sm">
        <ShoppingBag className="h-10 w-10 text-muted" strokeWidth={1.5} aria-hidden />
        <h2 className="mt-3 text-lg font-semibold">{quoteError ? "We couldn't load your cart" : "Your cart is empty"}</h2>
        {quoteError ? (
          <button type="button" onClick={retry} className="mt-4 rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white">
            Try again
          </button>
        ) : (
          <Link href="/" className="mt-4 flex h-11 items-center rounded-md bg-primary px-6 text-sm font-semibold text-white hover:bg-navy">
            Start Shopping
          </Link>
        )}
      </div>
    );
  }

  const blocked = quote.hasUnavailable || Boolean(promoCode && quote.promoError) || Boolean(rewardPoints && quote.rewardError);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
      {/* The order form; the summary column's submit button belongs to it via form="…". */}
      <form id={`${id}-form`} action={action} noValidate className="space-y-5">
        <input type="hidden" name="items" value={JSON.stringify(items)} />
        <input type="hidden" name="promoCode" value={promoCode ?? ""} />
        <input type="hidden" name="rewardPoints" value={rewardPoints} />

        <FormAlert message={state.error} />

        <Section icon={MapPin} title="Delivery Address">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id={`${id}-name`} label="Receiver's Name" name="name" autoComplete="name" maxLength={60} defaultValue={initial?.name ?? customer.name} error={errors.name} />
            <TextField id={`${id}-phone`} label="Mobile Number" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" defaultValue={initial?.phone ?? customer.phone} error={errors.phone} />
            <TextField id={`${id}-district`} label="District / City" name="district" autoComplete="address-level2" maxLength={60} placeholder="e.g. Dhaka" defaultValue={initial?.district} error={errors.district} />
            <TextField id={`${id}-area`} label="Area / Thana" name="area" autoComplete="address-level3" maxLength={60} placeholder="e.g. Mirpur" defaultValue={initial?.area} error={errors.area} />
          </div>
          <div className="mt-4">
            <TextField id={`${id}-address`} label="Full Address" name="address" autoComplete="street-address" maxLength={200} placeholder="House, road, block / village" defaultValue={initial?.address} error={errors.address} />
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" name="saveAddress" defaultChecked={state.values ? state.values.saveAddress === "on" : !savedAddress} className="h-4 w-4 cursor-pointer accent-primary" />
            Save as my delivery address
          </label>
        </Section>

        <Section icon={Truck} title="Delivery Method">
          <fieldset aria-describedby={errors.shippingMethod ? `${id}-shippingMethod-error` : undefined}>
            <legend className="sr-only">Delivery method</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {shippingMethods.map((method, index) => (
                <ChoiceCard
                  key={method.id}
                  id={index === 0 ? `${id}-shippingMethod` : undefined}
                  name="shippingMethod"
                  value={method.id}
                  checked={shippingMethod === method.id}
                  onChange={() => setShippingMethod(method.id)}
                  title={method.label}
                  aside={method.fee === 0 ? "Free" : formatBdt(method.fee)}
                  text={method.eta}
                />
              ))}
            </div>
            {errors.shippingMethod && <FieldError id={`${id}-shippingMethod-error`}>{errors.shippingMethod}</FieldError>}
          </fieldset>
        </Section>

        <Section icon={CreditCard} title="Payment Method">
          <fieldset aria-describedby={errors.paymentMethod ? `${id}-paymentMethod-error` : undefined}>
            <legend className="sr-only">Payment method</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {paymentMethods.map((method, index) => {
                const Icon = paymentIcons[method.id] ?? CreditCard;
                return (
                  <ChoiceCard
                    key={method.id}
                    id={index === 0 ? `${id}-paymentMethod` : undefined}
                    name="paymentMethod"
                    value={method.id}
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                    title={method.label}
                    icon={<Icon className="h-5 w-5 text-primary" strokeWidth={2} aria-hidden />}
                    text={method.description}
                  />
                );
              })}
            </div>
            {errors.paymentMethod && <FieldError id={`${id}-paymentMethod-error`}>{errors.paymentMethod}</FieldError>}
          </fieldset>
        </Section>

        <Section icon={NotebookPen} title="Order Note" optional>
          <label htmlFor={`${id}-note`} className="sr-only">
            Order note
          </label>
          <textarea
            id={`${id}-note`}
            name="note"
            rows={3}
            maxLength={500}
            defaultValue={state.values?.note}
            placeholder="Anything we should know about your order or delivery?"
            className="w-full rounded-md border border-border bg-white px-3.5 py-2.5 text-sm outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/25"
          />
        </Section>
      </form>

      <aside className="space-y-4 rounded-lg border border-border bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-[96px] xl:top-[140px]" aria-labelledby={`${id}-summary`}>
        <div className="flex items-center justify-between">
          <h2 id={`${id}-summary`} className="text-base font-semibold">
            Order Summary
          </h2>
          <Link href="/cart" className="text-sm font-semibold text-primary hover:underline">
            Edit cart
          </Link>
        </div>

        <ul className={`max-h-72 divide-y divide-border overflow-y-auto overscroll-contain rounded-md border border-border ${loading ? "opacity-70" : ""}`}>
          {quote.lines.map((line) => (
            <li key={line.productId} className="flex items-center gap-3 p-2.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-white p-1">
                <ProductImage src={line.image} alt="" width={48} height={48} sizes="48px" className="max-h-full w-auto object-contain" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px] font-medium leading-snug">{line.name}</p>
                <p className="text-xs text-muted">
                  {line.quantity} × {formatBdt(line.price)}
                  {!line.available && <span className="ml-1 font-semibold text-danger">· Unavailable</span>}
                </p>
              </div>
              <span className="shrink-0 text-[13px] font-semibold">{formatBdt(line.lineTotal)}</span>
            </li>
          ))}
        </ul>

        <PromoCodeForm quote={quote} loading={loading} />
        <RewardPointsForm quote={quote} loading={loading} loginNext="/checkout" />

        <div className="border-t border-border pt-4">
          <CartTotals quote={quote} shippingPending="Choose a delivery method" />
        </div>

        {quote.hasUnavailable && (
          <p className="flex items-start gap-2 text-[13px] text-danger" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
            <span>
              Some products are unavailable.{" "}
              <Link href="/cart" className="font-semibold underline">
                Review your cart
              </Link>
            </span>
          </p>
        )}

        <div>
          <label className="flex cursor-pointer items-start gap-2 text-[13px] leading-snug">
            <input
              id={`${id}-terms`}
              type="checkbox"
              name="terms"
              form={`${id}-form`}
              defaultChecked={state.values?.terms === "on"}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? `${id}-terms-error` : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary"
            />
            <span>I have read and agree to the Terms &amp; Conditions, Refund Policy and Privacy Policy.</span>
          </label>
          {errors.terms && <FieldError id={`${id}-terms-error`}>{errors.terms}</FieldError>}
        </div>

        <PlaceOrderButton formId={`${id}-form`} pending={pending} disabled={blocked || loading} total={quote.total} />
      </aside>
    </div>
  );
}

/** Lives in the summary column, outside the <form>, so it is linked with form="…". */
function PlaceOrderButton({ formId, pending, disabled, total }: { formId: string; pending: boolean; disabled: boolean; total: number }) {
  return (
    <button
      type="submit"
      form={formId}
      disabled={pending || disabled}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-bold text-white transition-colors hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : (
        <Lock className="h-4 w-4" strokeWidth={2.5} aria-hidden />
      )}
      {pending ? "Placing your order…" : `Place Order · ${formatBdt(total)}`}
    </button>
  );
}

function Section({ icon: Icon, title, optional, children }: { icon: typeof MapPin; title: string; optional?: boolean; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-white shadow-sm">
      <h2 className="flex items-center gap-2 border-b border-border px-4 py-3.5 text-base font-semibold sm:px-5">
        <Icon className="h-[18px] w-[18px] text-primary" strokeWidth={2.25} aria-hidden />
        {title}
        {optional && <span className="text-xs font-normal text-muted">(optional)</span>}
      </h2>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ChoiceCard({
  id,
  name,
  value,
  checked,
  onChange,
  title,
  text,
  aside,
  icon,
}: {
  id?: string;
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  text: string;
  aside?: string;
  icon?: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-md border p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40 ${
        checked ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
      }`}
    >
      <input id={id} type="radio" name={name} value={value} checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-primary" />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold">
            {icon}
            {title}
          </span>
          {aside && <span className="shrink-0 text-sm font-bold text-primary">{aside}</span>}
        </span>
        <span className="mt-0.5 block text-xs leading-snug text-muted">{text}</span>
      </span>
    </label>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-danger">
      {children}
    </p>
  );
}

function CheckoutSkeleton() {
  const bar = "animate-pulse rounded bg-background motion-reduce:animate-none";
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]" aria-hidden>
      <div className="space-y-5">
        {[260, 130, 130].map((height, index) => (
          <div key={index} className="rounded-lg border border-border bg-white p-5 shadow-sm" style={{ height }}>
            <div className={`h-5 w-40 ${bar}`} />
          </div>
        ))}
      </div>
      <div className="h-[520px] rounded-lg border border-border bg-white p-5 shadow-sm">
        <div className={`h-5 w-36 ${bar}`} />
      </div>
    </div>
  );
}
