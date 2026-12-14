"use client";

import { useState, useTransition } from "react";
import { Ban, CheckCircle2, MessageSquarePlus, Save } from "lucide-react";
import { addNote, updateOrderStatus, updatePaymentStatus } from "@/app/admin/(panel)/orders/actions";
import { orderStatusLabel, paymentStatusOptions } from "@/components/admin/ui/Badge";
import { Button } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { Checkbox, Select, Textarea } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import type { OrderStatus, PaymentStatus } from "@/types/account";
import type { OrderActionResult } from "@/types/admin-order";

/** Runs a server action with a toast; returns true when it saved. */
function useOrderAction() {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<OrderActionResult>, onDone?: () => void) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        toast.success(result.message);
        onDone?.();
      } else {
        toast.error("Nothing was changed", result.message);
      }
    });
  return { pending, run };
}

const FINAL_TEXT: Partial<Record<OrderStatus, string>> = {
  delivered: "This order was delivered. Its status can't change any more.",
  cancelled: "This order was cancelled. Its status can't change any more.",
};

/** Move the order to its next status, with an optional note and SMS to the customer. */
export function OrderStatusForm({ number, status, allowed }: { number: string; status: OrderStatus; allowed: OrderStatus[] }) {
  const confirm = useConfirm();
  const { pending, run } = useOrderAction();
  // The first allowed status is the normal next step (cancel is always last).
  const [next, setNext] = useState<OrderStatus | "">(allowed[0] ?? "");
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);

  if (allowed.length === 0) {
    return <p className="text-sm text-muted">{FINAL_TEXT[status] ?? "This order's status can't change."}</p>;
  }

  const submit = async () => {
    if (!next) return;
    if (next === "cancelled") {
      const ok = await confirm({
        title: `Cancel order ${number}?`,
        description: "The items go back into stock and any reward points used are returned to the customer. This can't be undone.",
        confirmLabel: "Cancel order",
        cancelLabel: "Keep order",
        danger: true,
      });
      if (!ok) return;
    }
    run(() => updateOrderStatus(number, { status: next, note, notify }), () => setNote(""));
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Select
        id="order-next-status"
        label="Change status to"
        value={next}
        onChange={(event) => setNext(event.target.value as OrderStatus)}
        options={allowed.map((value) => ({ value, label: orderStatusLabel(value) }))}
      />
      <Textarea
        id="order-status-note"
        label="Note for the history"
        hint="Optional. E.g. the courier and tracking number."
        rows={2}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <Checkbox
        id="order-notify"
        label="Send an SMS to the customer"
        description="Tells them the new status of their order."
        checked={notify}
        onChange={(event) => setNotify(event.target.checked)}
      />
      <Button
        type="submit"
        variant={next === "cancelled" ? "danger" : "primary"}
        icon={next === "cancelled" ? Ban : CheckCircle2}
        disabled={!next}
        loading={pending}
        className="w-full"
      >
        {next === "cancelled" ? "Cancel order" : `Mark as ${orderStatusLabel(next || allowed[0])}`}
      </Button>
    </form>
  );
}

/** Payment status, e.g. mark a Cash on Delivery order paid once the courier hands over the money. */
export function PaymentStatusForm({ number, paymentStatus }: { number: string; paymentStatus: PaymentStatus }) {
  const { pending, run } = useOrderAction();
  const [value, setValue] = useState<PaymentStatus>(paymentStatus);
  // Follow a saved change (the page re-renders with the new value).
  const [seen, setSeen] = useState(paymentStatus);
  if (seen !== paymentStatus) {
    setSeen(paymentStatus);
    setValue(paymentStatus);
  }

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => updatePaymentStatus(number, value));
      }}
    >
      <Select
        id="order-payment-status"
        label="Payment status"
        className="min-w-0 flex-1"
        value={value}
        onChange={(event) => setValue(event.target.value as PaymentStatus)}
        options={paymentStatusOptions}
      />
      <Button type="submit" variant="secondary" icon={Save} loading={pending} disabled={value === paymentStatus}>
        Save
      </Button>
    </form>
  );
}

/** Internal note for the team (never shown to the customer). */
export function OrderNoteForm({ number }: { number: string }) {
  const { pending, run } = useOrderAction();
  const [body, setBody] = useState("");

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (body.trim()) run(() => addNote(number, body), () => setBody(""));
      }}
    >
      <Textarea
        id="order-note"
        label="Add an internal note"
        hint="Only staff see notes."
        rows={2}
        maxLength={1000}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" variant="secondary" icon={MessageSquarePlus} loading={pending} disabled={!body.trim()}>
          Add Note
        </Button>
      </div>
    </form>
  );
}
