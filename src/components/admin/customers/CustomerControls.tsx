"use client";

import { useState, useTransition } from "react";
import { Ban, ShieldCheck } from "lucide-react";
import { blockCustomerAction, unblockCustomerAction } from "@/app/admin/(panel)/customers/actions";
import { Button } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { Textarea } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import type { AdminCustomer } from "@/types/admin-customer";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});

const REASON_MAX = 500;

/**
 * Account status: block with a reason (signs the customer out and stops logins,
 * password resets and new orders), or unblock.
 */
export function AccountStatusForm({ customer }: { customer: AdminCustomer }) {
  const confirm = useConfirm();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>();

  if (customer.block) {
    const { block } = customer;
    const unblock = async () => {
      const ok = await confirm({
        title: `Unblock ${customer.name}?`,
        description: "They can log in, reset their password and place orders again.",
        confirmLabel: "Unblock",
        cancelLabel: "Keep blocked",
      });
      if (!ok) return;
      startTransition(async () => {
        const result = await unblockCustomerAction(customer.id);
        if (result.ok) toast.success(result.message);
        else toast.error("Nothing was changed", result.message);
      });
    };
    return (
      <div className="space-y-4 text-sm">
        <div className="rounded-md border border-danger/25 bg-danger/5 px-3.5 py-3">
          <p className="font-semibold text-danger">This account is blocked.</p>
          <p className="mt-1 whitespace-pre-line break-words text-foreground">{block.reason}</p>
          <p className="mt-1.5 text-xs text-muted">
            Blocked by {block.by} · {dateTime.format(new Date(block.at))}
          </p>
        </div>
        <p className="text-muted">They can&rsquo;t log in, reset their password or place orders.</p>
        <Button type="button" variant="secondary" icon={ShieldCheck} loading={pending} onClick={unblock} className="w-full">
          Unblock customer
        </Button>
      </div>
    );
  }

  const submit = async () => {
    const text = reason.trim();
    if (text.length < 3) {
      setError("Write why you're blocking this customer.");
      document.getElementById("block-reason")?.focus();
      return;
    }
    setError(undefined);
    const ok = await confirm({
      title: `Block ${customer.name}?`,
      description:
        "They are signed out on every device and can't log in, reset their password or place orders until you unblock them. Orders already placed are not changed.",
      confirmLabel: "Block customer",
      cancelLabel: "Keep active",
      danger: true,
    });
    if (!ok) return;
    startTransition(async () => {
      const result = await blockCustomerAction(customer.id, text);
      if (result.ok) {
        setReason("");
        toast.success(result.message);
      } else if (result.field === "reason") {
        setError(result.message);
      } else {
        toast.error("Nothing was changed", result.message);
      }
    });
  };

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <p className="text-sm text-muted">Active: they can log in and place orders.</p>
      <Textarea
        id="block-reason"
        label="Reason for blocking"
        hint="Staff only. E.g. repeated fake orders or refused deliveries."
        rows={3}
        maxLength={REASON_MAX}
        value={reason}
        error={error}
        onChange={(event) => {
          setReason(event.target.value);
          if (error) setError(undefined);
        }}
      />
      <Button type="submit" variant="danger" icon={Ban} loading={pending} className="w-full">
        Block customer
      </Button>
    </form>
  );
}
