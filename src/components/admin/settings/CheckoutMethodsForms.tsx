"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { AlertCircle, ArrowDown, ArrowUp, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { savePaymentMethodsAction, saveShippingMethodsAction } from "@/app/admin/(panel)/settings/actions";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { Button } from "@/components/admin/ui/Button";
import { Switch, TextInput } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import { cx } from "@/components/admin/ui/cx";
import {
  MAX_SHIPPING_METHODS,
  METHOD_DESCRIPTION_MAX,
  METHOD_ETA_MAX,
  METHOD_LABEL_MAX,
  NO_PAYMENT_ON,
  NO_SHIPPING_ON,
} from "@/lib/admin-settings-fields";
import type { AdminPaymentMethod, AdminShippingMethod, SettingsSaveResult } from "@/types/admin-settings";

/*
 * Store Settings: delivery and payment methods. Each card edits its whole list and
 * saves it in one request; the list order is the checkout order.
 */

/** Hides the field label from lg up, where the column headings name the fields. */
const inRow = "lg:[&>label]:sr-only";

function move<T>(rows: T[], index: number, by: -1 | 1): T[] {
  const next = [...rows];
  const [row] = next.splice(index, 1);
  next.splice(index + by, 0, row);
  return next;
}

function MoveButtons({ index, count, name, onMove }: { index: number; count: number; name: string; onMove: (by: -1 | 1) => void }) {
  const button =
    "flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-background hover:text-foreground disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="flex gap-1 lg:flex-col lg:gap-0.5">
      <button type="button" className={button} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${name} up`}>
        <ArrowUp className="h-4 w-4" strokeWidth={2.25} aria-hidden />
      </button>
      <button type="button" className={button} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${name} down`}>
        <ArrowDown className="h-4 w-4" strokeWidth={2.25} aria-hidden />
      </button>
    </div>
  );
}

/** Shared save handling: errors, toast, warning before leaving with unsaved changes. */
function useListSave(
  cardRef: RefObject<HTMLDivElement | null>,
  save: () => Promise<SettingsSaveResult>,
  apply: (result: Extract<SettingsSaveResult, { ok: true }>) => void,
  done: string,
) {
  const toast = useToast();
  const [saving, startSaving] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const submit = () =>
    startSaving(async () => {
      const result = await save();
      if (result.ok) {
        apply(result);
        setErrors({});
        setMessage(null);
        setDirty(false);
        toast.success(done);
        return;
      }
      setErrors(result.errors);
      setMessage(result.errors.methods ?? result.message);
      requestAnimationFrame(() => {
        const target = cardRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? cardRef.current?.querySelector<HTMLElement>("[role=alert]");
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
        target?.focus({ preventScroll: true });
      });
    });

  const reset = () => {
    setErrors({});
    setMessage(null);
    setDirty(false);
  };

  return { saving, dirty, setDirty, errors, message, submit, reset };
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      tabIndex={-1}
      className="mb-4 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger/5 px-3 py-2 text-sm font-medium text-danger outline-none"
    >
      <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
      {children}
    </p>
  );
}

export function Footer({
  dirty,
  saving,
  onReset,
  onSave,
  saveLabel,
  children,
}: {
  dirty: boolean;
  saving: boolean;
  onReset: () => void;
  onSave: () => void;
  saveLabel: string;
  children?: ReactNode;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
      {children}
      <p className="ml-auto text-sm text-muted" aria-live="polite">
        {saving ? (
          "Saving…"
        ) : dirty ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-[#8a6400]">
            <span className="h-2 w-2 rounded-full bg-brand-gold" aria-hidden />
            Unsaved changes
          </span>
        ) : null}
      </p>
      {dirty ? (
        <Button variant="secondary" icon={RotateCcw} onClick={onReset} disabled={saving}>
          Undo
        </Button>
      ) : null}
      <Button icon={Save} onClick={onSave} loading={saving} disabled={!dirty}>
        {saveLabel}
      </Button>
    </div>
  );
}

type ShippingDraft = Omit<AdminShippingMethod, "fee"> & { fee: string; key: string; isNew: boolean };

const toShippingDrafts = (methods: AdminShippingMethod[]): ShippingDraft[] =>
  methods.map((method) => ({ ...method, fee: String(method.fee), key: method.id, isNew: false }));

/** Delivery methods: name, fee, delivery time, on / off, order; add and remove. */
export function ShippingMethodsForm({ methods }: { methods: AdminShippingMethod[] }) {
  const [saved, setSaved] = useState(methods);
  const [rows, setRows] = useState<ShippingDraft[]>(() => toShippingDrafts(methods));
  const nextKey = useRef(1);
  const cardRef = useRef<HTMLDivElement>(null);
  const { saving, dirty, setDirty, errors, message, submit, reset } = useListSave(
    cardRef,
    () =>
      saveShippingMethodsAction(
        rows.map((row) => ({
          id: row.isNew ? null : row.id,
          label: row.label,
          fee: row.fee, // text: the action rejects an empty fee instead of reading it as free
          eta: row.eta,
          isActive: row.isActive,
        })),
      ),
    (result) => {
      setSaved(result.settings.shippingMethods);
      setRows(toShippingDrafts(result.settings.shippingMethods));
    },
    "Delivery methods saved",
  );

  const change = (next: ShippingDraft[]) => {
    setRows(next);
    setDirty(true);
  };
  const update = (index: number, patch: Partial<ShippingDraft>) => change(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const onCount = rows.filter((row) => row.isActive).length;
  const removed = saved.filter((method) => !rows.some((row) => !row.isNew && row.id === method.id));

  return (
    <AdminCard
      title="Delivery methods"
      description="Customers pick one at checkout, in this order. Orders already placed keep their name and fee."
    >
      <div ref={cardRef}>
        {message ? <Alert>{message}</Alert> : null}

        <div className="hidden grid-cols-[1.75rem_minmax(0,1.2fr)_8rem_minmax(0,1.3fr)_4.5rem_2.25rem] gap-3 px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted lg:grid">
          <span />
          <span>Name</span>
          <span>Fee</span>
          <span>Delivery time</span>
          <span>On</span>
          <span />
        </div>

        <ul className="grid gap-3">
          {rows.map((row, index) => {
            const err = (field: string) => errors[`${index}.${field}`];
            const name = row.label || "new method";
            return (
              <li
                key={row.key}
                className={cx(
                  "grid gap-3 rounded-lg border p-3 lg:grid-cols-[1.75rem_minmax(0,1.2fr)_8rem_minmax(0,1.3fr)_4.5rem_2.25rem] lg:items-start",
                  row.isActive ? "border-border bg-white" : "border-dashed border-border bg-background/60",
                )}
              >
                <div className="flex items-center justify-between gap-2 lg:contents">
                  <MoveButtons index={index} count={rows.length} name={name} onMove={(by) => change(move(rows, index, by))} />
                  <span className="text-xs font-medium text-muted lg:hidden">
                    {row.isNew ? "New" : `Checkout option ${index + 1}`}
                    {row.isNew ? null : <span className="ml-2 font-mono text-[11px]">{row.id}</span>}
                  </span>
                </div>
                <TextInput
                  id={`shipping-${row.key}-label`}
                  label="Name"
                  className={inRow}
                  value={row.label}
                  maxLength={METHOD_LABEL_MAX}
                  onChange={(event) => update(index, { label: event.target.value })}
                  placeholder="e.g. Express Dhaka"
                  error={err("label")}
                />
                <TextInput
                  id={`shipping-${row.key}-fee`}
                  label="Fee"
                  className={inRow}
                  prefix="৳"
                  inputMode="numeric"
                  value={row.fee}
                  onChange={(event) => update(index, { fee: event.target.value.replace(/[^\d,]/g, "") })}
                  placeholder="0"
                  error={err("fee")}
                  hint={row.fee !== "" && Number(row.fee.replace(/,/g, "")) === 0 ? "Free" : undefined}
                />
                <TextInput
                  id={`shipping-${row.key}-eta`}
                  label="Delivery time"
                  className={inRow}
                  value={row.eta}
                  maxLength={METHOD_ETA_MAX}
                  onChange={(event) => update(index, { eta: event.target.value })}
                  placeholder="e.g. 1–2 working days"
                  error={err("eta")}
                />
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 lg:contents">
                  <Switch
                    id={`shipping-${row.key}-active`}
                    label={<span className="lg:sr-only">{row.isActive ? "Shown at checkout" : "Hidden from checkout"}</span>}
                    checked={row.isActive}
                    onChange={(event) => update(index, { isActive: event.target.checked })}
                    className="flex-1 lg:mt-2 lg:justify-start"
                    aria-label={`${name}: shown at checkout`}
                  />
                  <button
                    type="button"
                    onClick={() => change(rows.filter((_, i) => i !== index))}
                    disabled={rows.length === 1}
                    className="flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:pointer-events-none disabled:opacity-30 lg:mt-0.5"
                    aria-label={`Remove ${name}`}
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {removed.length > 0 ? (
          <p className="mt-3 text-sm text-muted">
            Removed when you save: {removed.map((method) => method.label).join(", ")}. To hide one for a while, turn it off instead.
          </p>
        ) : null}
        {onCount === 0 ? <p className="mt-3 text-sm font-medium text-danger">{NO_SHIPPING_ON}</p> : null}

        <Footer
          dirty={dirty}
          saving={saving}
          saveLabel="Save Delivery Methods"
          onSave={submit}
          onReset={() => {
            setRows(toShippingDrafts(saved));
            reset();
          }}
        >
          <Button
            variant="secondary"
            icon={Plus}
            disabled={rows.length >= MAX_SHIPPING_METHODS}
            onClick={() => {
              const key = `new-${nextKey.current++}`;
              change([...rows, { id: "", key, isNew: true, label: "", fee: "", eta: "", isActive: true }]);
              requestAnimationFrame(() => document.getElementById(`shipping-${key}-label`)?.focus());
            }}
          >
            Add delivery method
          </Button>
        </Footer>
      </div>
    </AdminCard>
  );
}

type PaymentDraft = AdminPaymentMethod;

const PAYMENT_NOTES: Record<string, string> = {
  cod: "The customer pays the courier in cash.",
  online: "Opens the SSLCommerz payment page (bKash, Nagad, Rocket, cards). Checkout only shows it while the gateway is set up.",
};

/** Payment methods: name, description, on / off and order. The methods themselves are fixed in code. */
export function PaymentMethodsForm({ methods }: { methods: AdminPaymentMethod[] }) {
  const [saved, setSaved] = useState(methods);
  const [rows, setRows] = useState<PaymentDraft[]>(methods);
  const cardRef = useRef<HTMLDivElement>(null);
  const { saving, dirty, setDirty, errors, message, submit, reset } = useListSave(
    cardRef,
    () => savePaymentMethodsAction(rows),
    (result) => {
      setSaved(result.settings.paymentMethods);
      setRows(result.settings.paymentMethods);
    },
    "Payment methods saved",
  );

  const change = (next: PaymentDraft[]) => {
    setRows(next);
    setDirty(true);
  };
  const update = (index: number, patch: Partial<PaymentDraft>) => change(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const onCount = rows.filter((row) => row.isActive).length;

  return (
    <AdminCard title="Payment methods" description="Customers pick one at checkout, in this order. Turn one off to hide it.">
      <div ref={cardRef}>
        {message ? <Alert>{message}</Alert> : null}
        <ul className="grid gap-3">
          {rows.map((row, index) => {
            const err = (field: string) => errors[`${index}.${field}`];
            return (
              <li
                key={row.id}
                className={cx(
                  "grid gap-3 rounded-lg border p-3 lg:grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1.6fr)_11rem] lg:items-start",
                  row.isActive ? "border-border bg-white" : "border-dashed border-border bg-background/60",
                )}
              >
                <div className="flex items-center justify-between gap-2 lg:contents">
                  <MoveButtons index={index} count={rows.length} name={row.label || row.id} onMove={(by) => change(move(rows, index, by))} />
                  <span className="font-mono text-[11px] text-muted lg:hidden">{row.id}</span>
                </div>
                <TextInput
                  id={`payment-${row.id}-label`}
                  label="Name"
                  value={row.label}
                  maxLength={METHOD_LABEL_MAX}
                  onChange={(event) => update(index, { label: event.target.value })}
                  error={err("label")}
                  hint={PAYMENT_NOTES[row.id]}
                />
                <TextInput
                  id={`payment-${row.id}-description`}
                  label="Line under the name"
                  value={row.description}
                  maxLength={METHOD_DESCRIPTION_MAX}
                  onChange={(event) => update(index, { description: event.target.value })}
                  error={err("description")}
                  hint={`${row.description.length}/${METHOD_DESCRIPTION_MAX}`}
                />
                <Switch
                  id={`payment-${row.id}-active`}
                  label={row.isActive ? "Shown at checkout" : "Hidden from checkout"}
                  checked={row.isActive}
                  onChange={(event) => update(index, { isActive: event.target.checked })}
                  className="border-t border-border pt-3 lg:mt-7 lg:border-t-0 lg:pt-0"
                />
              </li>
            );
          })}
        </ul>
        {onCount === 0 ? <p className="mt-3 text-sm font-medium text-danger">{NO_PAYMENT_ON}</p> : null}
        <Footer
          dirty={dirty}
          saving={saving}
          saveLabel="Save Payment Methods"
          onSave={submit}
          onReset={() => {
            setRows(saved);
            reset();
          }}
        />
      </div>
    </AdminCard>
  );
}
