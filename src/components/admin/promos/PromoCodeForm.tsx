"use client";

import { startTransition, useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, BadgePercent, Banknote, Save, Trash2 } from "lucide-react";
import { deletePromoAction, savePromo } from "@/app/admin/(panel)/promo-codes/actions";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { PromoStatusBadge } from "@/components/admin/ui/Badge";
import { Button, ButtonLink } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { Switch, TextInput } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import { cx } from "@/components/admin/ui/cx";
import { describeDiscount, PROMO_LABEL_MAX, toDhakaInput } from "@/lib/admin-promo-form";
import { formatBdt } from "@/lib/format";
import type { AdminPromoCode, PromoFormState, PromoType } from "@/types/admin-promo";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

/** Mobile order of the cards (one column); from xl the two columns keep DOM order. */
const ORDER = ["", "order-1", "order-2", "order-3", "order-4", "order-5", "order-6", "order-7", "order-8"];
const order = (n: number) => cx(ORDER[n], "xl:order-none");

const digits = (value: string) => value.replace(/[^\d,]/g, "");
const toNumber = (value: string) => (value.replace(/,/g, "") === "" ? null : Number(value.replace(/,/g, "")));
const show = (n: number | null) => (n === null ? "" : String(n));

/** "2026-12-31T23:59" (Dhaka) → "31 Dec 2026, 11:59 pm". */
const formatInput = (value: string) => (value ? dateTime.format(new Date(`${value}:00+06:00`)) : "");

const TYPES: { value: PromoType; label: string; description: string; icon: typeof Banknote }[] = [
  { value: "fixed", label: "Fixed amount", description: "Taka off the order", icon: Banknote },
  { value: "percent", label: "Percentage", description: "Part of the subtotal", icon: BadgePercent },
];

/** Add / edit promo code. */
export function PromoCodeForm({ promo }: { promo: AdminPromoCode | null }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, saving] = useActionState<PromoFormState, FormData>(savePromo.bind(null, promo?.id ?? null), {});
  const [deleting, startDelete] = useTransition();
  const [dirty, setDirty] = useState(false);

  const [code, setCode] = useState(promo?.code ?? "");
  const [label, setLabel] = useState(promo?.label ?? "");
  const [type, setType] = useState<PromoType>(promo?.type ?? "fixed");
  const [amount, setAmount] = useState(show(promo?.amount ?? null));
  const [percent, setPercent] = useState(show(promo?.percent ?? null));
  const [maxDiscount, setMaxDiscount] = useState(show(promo?.maxDiscount ?? null));
  const [minSubtotal, setMinSubtotal] = useState(promo && promo.minSubtotal > 0 ? String(promo.minSubtotal) : "");
  const [startsAt, setStartsAt] = useState(toDhakaInput(promo?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toDhakaInput(promo?.endsAt ?? null));
  const [usageLimit, setUsageLimit] = useState(show(promo?.usageLimit ?? null));
  const [perCustomerLimit, setPerCustomerLimit] = useState(show(promo?.perCustomerLimit ?? null));
  const [isActive, setIsActive] = useState(promo?.isActive ?? true);

  const errors = state.errors ?? {};
  const codeLocked = Boolean(promo && promo.orderCount > 0);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // After a save: toast and back to the list. After errors: bring the first one into view.
  const handled = useRef<PromoFormState | null>(null);
  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.savedAt) {
      toast.success(promo ? "Changes saved" : "Promo code added", code);
      router.push("/admin/promo-codes");
      return;
    }
    if (state.errors || state.message) {
      const target =
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? document.getElementById("promo-form-alert");
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
      target?.focus({ preventScroll: true });
    }
  }, [state, promo, code, router, toast]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (codeLocked && promo) form.set("code", promo.code);
    startTransition(() => formAction(form));
  };

  const onDelete = async () => {
    if (!promo) return;
    const ok = await confirm({
      title: "Delete this promo code?",
      description: `${promo.code} will stop working at checkout. This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    startDelete(async () => {
      const result = await deletePromoAction(promo.id);
      if (result.ok) {
        setDirty(false);
        toast.success("Promo code deleted", promo.code);
        router.push("/admin/promo-codes");
      } else {
        toast.error("Could not delete", result.message);
      }
    });
  };

  // Live summary.
  const discountText = describeDiscount({ type, amount: toNumber(amount), percent: toNumber(percent), maxDiscount: toNumber(maxDiscount) });
  const min = toNumber(minSubtotal) ?? 0;
  const example = Math.max(min, 10_000);
  const exampleOff = (() => {
    const off =
      type === "fixed"
        ? (toNumber(amount) ?? 0)
        : Math.min(toNumber(maxDiscount) ?? Infinity, Math.round((example * (toNumber(percent) ?? 0)) / 100));
    return Math.max(0, Math.min(off, example));
  })();
  const limitText = [
    usageLimit ? `${usageLimit} ${usageLimit === "1" ? "use" : "uses"} in total` : "No limit on total uses",
    perCustomerLimit ? `${perCustomerLimit} per customer` : "",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <form ref={formRef} onSubmit={onSubmit} onChange={() => setDirty(true)} noValidate>
      {state.message && !state.savedAt ? (
        <p
          id="promo-form-alert"
          role="alert"
          tabIndex={-1}
          className="mb-6 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger/5 px-4 py-3 text-sm font-medium text-danger outline-none"
        >
          <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        {/* Main column */}
        <div className="contents xl:flex xl:flex-col xl:gap-6">
          <AdminCard title="Code" className={order(1)}>
            <div className="grid gap-4">
              <TextInput
                id="code"
                name="code"
                label="Promo code"
                required
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
                readOnly={codeLocked}
                maxLength={40}
                spellCheck={false}
                autoComplete="off"
                placeholder="e.g. MMTECH500"
                className="[&_input]:font-mono [&_input]:font-semibold [&_input]:tracking-wide [&_input:read-only]:bg-background"
                error={errors.code}
                hint={
                  codeLocked
                    ? "This code is on orders already, so it can't be changed. Turn it off and add a new code instead."
                    : "Letters, numbers and dashes. Customers can type it in small letters too."
                }
              />
              <TextInput
                id="label"
                name="label"
                label="What customers see"
                required
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                maxLength={PROMO_LABEL_MAX}
                placeholder="e.g. ৳500 off orders over ৳5,000"
                error={errors.label}
                hint={`Shown in the cart when the code is applied. ${label.length}/${PROMO_LABEL_MAX}`}
              />
            </div>
          </AdminCard>

          <AdminCard title="Discount" className={order(2)}>
            <div className="grid gap-4">
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold text-foreground">Type</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {TYPES.map((option) => {
                    const Icon = option.icon;
                    const checked = type === option.value;
                    return (
                      <label
                        key={option.value}
                        className={cx(
                          "flex cursor-pointer items-center gap-3 rounded-md border bg-white px-3.5 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
                          checked ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/50",
                        )}
                      >
                        <input
                          type="radio"
                          name="type"
                          value={option.value}
                          checked={checked}
                          onChange={() => setType(option.value)}
                          className="sr-only"
                        />
                        <span
                          className={cx(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                            checked ? "bg-primary text-white" : "bg-background text-muted",
                          )}
                        >
                          <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                        </span>
                        <span className="min-w-0 text-sm leading-tight">
                          <span className="block font-semibold text-foreground">{option.label}</span>
                          <span className="mt-0.5 block text-xs text-muted">{option.description}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {type === "fixed" ? (
                <TextInput
                  key="amount"
                  id="amount"
                  name="amount"
                  label="Amount off"
                  prefix="৳"
                  inputMode="numeric"
                  required
                  value={amount}
                  onChange={(event) => setAmount(digits(event.target.value))}
                  placeholder="500"
                  error={errors.amount}
                  hint="Never more than the order's subtotal."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput
                    key="percent"
                    id="percent"
                    name="percent"
                    label="Percentage off"
                    suffix="%"
                    inputMode="numeric"
                    required
                    value={percent}
                    onChange={(event) => setPercent(event.target.value.replace(/\D/g, "").slice(0, 3))}
                    placeholder="5"
                    error={errors.percent}
                  />
                  <TextInput
                    id="max_discount"
                    name="max_discount"
                    label="Most it takes off"
                    prefix="৳"
                    inputMode="numeric"
                    value={maxDiscount}
                    onChange={(event) => setMaxDiscount(digits(event.target.value))}
                    placeholder="No cap"
                    error={errors.max_discount}
                    hint="Leave empty for no cap."
                  />
                </div>
              )}

              <TextInput
                id="min_subtotal"
                name="min_subtotal"
                label="Minimum order"
                prefix="৳"
                inputMode="numeric"
                value={minSubtotal}
                onChange={(event) => setMinSubtotal(digits(event.target.value))}
                placeholder="Any order"
                error={errors.min_subtotal}
                hint="The cart subtotal (before delivery) must be at least this. Leave empty for any order."
              />
            </div>
          </AdminCard>

          <AdminCard title="Dates" description="Bangladesh time." className={order(4)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="starts_at"
                name="starts_at"
                label="Starts"
                type="datetime-local"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
                error={errors.starts_at}
                hint="Leave empty to start now."
              />
              <TextInput
                id="ends_at"
                name="ends_at"
                label="Ends"
                type="datetime-local"
                value={endsAt}
                min={startsAt || undefined}
                onChange={(event) => setEndsAt(event.target.value)}
                error={errors.ends_at}
                hint="Leave empty to keep it running."
              />
            </div>
          </AdminCard>

          <AdminCard title="Usage limits" description="A cancelled order gives its use back." className={order(5)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="usage_limit"
                name="usage_limit"
                label="Total uses"
                inputMode="numeric"
                value={usageLimit}
                onChange={(event) => setUsageLimit(event.target.value.replace(/\D/g, ""))}
                placeholder="No limit"
                error={errors.usage_limit}
                hint="How many orders can use it in all."
              />
              <TextInput
                id="per_customer_limit"
                name="per_customer_limit"
                label="Uses per customer"
                inputMode="numeric"
                value={perCustomerLimit}
                onChange={(event) => setPerCustomerLimit(event.target.value.replace(/\D/g, ""))}
                placeholder="No limit"
                error={errors.per_customer_limit}
                hint="Set 1 for a one-time code."
              />
            </div>
          </AdminCard>
        </div>

        {/* Side column */}
        <div className="contents xl:flex xl:flex-col xl:gap-6">
          <AdminCard title="Status" className={order(3)}>
            <Switch
              id="is_active"
              name="is_active"
              value="1"
              label="Turned on"
              description={isActive ? "Customers can use the code within its dates." : "Nobody can use the code until you turn it on."}
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            {promo ? (
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
                <span className="text-muted">Right now</span>
                <PromoStatusBadge status={promo.status} />
              </div>
            ) : null}
          </AdminCard>

          <AdminCard title="Summary" className={order(6)}>
            <p className="font-mono text-base font-bold tracking-wide text-navy">{code || "CODE"}</p>
            <ul className="mt-2 space-y-1.5 text-sm text-foreground/85">
              <li>
                <span className="font-semibold text-foreground">{discountText}</span>
                {min > 0 ? ` on orders over ${formatBdt(min)}` : " on any order"}
              </li>
              <li>
                {startsAt ? `From ${formatInput(startsAt)}` : promo ? "No start date" : "Starts as soon as it's saved"}
                {endsAt ? ` until ${formatInput(endsAt)}` : ", no end date"}
              </li>
              <li>{limitText}</li>
            </ul>
            {exampleOff > 0 ? (
              <p className="mt-3 rounded-md bg-success/10 px-3 py-2 text-sm font-medium text-success">
                A {formatBdt(example)} order gets {formatBdt(exampleOff)} off.
              </p>
            ) : null}
          </AdminCard>

          {promo ? (
            <AdminCard title="Usage" className={order(7)}>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md bg-background px-3 py-2">
                  <dt className="text-xs text-muted">Used</dt>
                  <dd className="text-lg font-semibold tabular-nums">
                    {promo.usedCount}
                    {promo.usageLimit !== null ? <span className="text-sm font-normal text-muted"> / {promo.usageLimit}</span> : null}
                  </dd>
                </div>
                <div className="rounded-md bg-background px-3 py-2">
                  <dt className="text-xs text-muted">Discount given</dt>
                  <dd className="text-lg font-semibold tabular-nums">{formatBdt(promo.discountGiven)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted">
                {promo.lastUsedAt ? `Last used ${dateTime.format(new Date(promo.lastUsedAt))}.` : "Not used yet."}
                {promo.orderCount > promo.usedCount
                  ? ` ${promo.orderCount - promo.usedCount} cancelled ${promo.orderCount - promo.usedCount === 1 ? "order" : "orders"} also had it.`
                  : ""}
              </p>
              <p className="mt-3 border-t border-border pt-3 text-xs text-muted">Last updated {dateTime.format(new Date(promo.updatedAt))}</p>
            </AdminCard>
          ) : null}

          {promo ? (
            <AdminCard title="Danger zone" className={cx(order(8), "border-danger/25")}>
              <p className="text-sm text-muted">
                {codeLocked
                  ? "This code is on orders, so it can't be deleted. Turn it off instead."
                  : "Deleting removes the code for good. It hasn't been used on any order."}
              </p>
              <Button
                variant="secondary"
                icon={Trash2}
                loading={deleting}
                disabled={codeLocked}
                onClick={onDelete}
                className="mt-3 hover:border-danger hover:text-danger"
              >
                Delete promo code
              </Button>
            </AdminCard>
          ) : null}
        </div>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-border bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgb(9_43_80/0.06)] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <p className="mr-auto text-sm text-muted" aria-live="polite">
          {saving ? (
            "Saving…"
          ) : dirty ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#8a6400]">
              <span className="h-2 w-2 rounded-full bg-brand-gold" aria-hidden />
              Unsaved changes
            </span>
          ) : promo ? (
            "No changes"
          ) : (
            "New promo code"
          )}
        </p>
        <ButtonLink href="/admin/promo-codes" variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" icon={Save} loading={saving} disabled={deleting}>
          {promo ? "Save Changes" : "Save Promo Code"}
        </Button>
      </div>
    </form>
  );
}
