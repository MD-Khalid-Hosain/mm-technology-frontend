"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveStoreDetailsAction } from "@/app/admin/(panel)/settings/actions";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { Textarea, TextInput } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import { Alert, Footer } from "@/components/admin/settings/CheckoutMethodsForms";
import { INVOICE_NOTE_MAX, STORE_ADDRESS_MAX, STORE_NAME_MAX, STORE_TRADE_LICENCE_MAX } from "@/lib/admin-settings-fields";
import type { StoreDetails } from "@/types/invoice";

type Draft = { name: string; address: string; phone: string; email: string; tradeLicence: string; invoiceNote: string };

const toDraft = (details: StoreDetails): Draft => ({
  ...details,
  tradeLicence: details.tradeLicence ?? "",
  invoiceNote: details.invoiceNote ?? "",
});

/** Seller block printed at the top of every invoice and packing slip, plus the small print. */
export function StoreDetailsForm({ details }: { details: StoreDetails }) {
  const toast = useToast();
  const cardRef = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState(() => toDraft(details));
  const [draft, setDraft] = useState(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const submit = () =>
    startSaving(async () => {
      const result = await saveStoreDetailsAction(draft);
      if (result.ok) {
        const next = toDraft(result.settings.storeDetails ?? { ...draft, tradeLicence: draft.tradeLicence || null, invoiceNote: draft.invoiceNote || null });
        setSaved(next);
        setDraft(next);
        setErrors({});
        setMessage(null);
        toast.success("Invoice details saved");
        return;
      }
      setErrors(result.errors);
      setMessage(result.message);
      requestAnimationFrame(() => {
        const target =
          cardRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? cardRef.current?.querySelector<HTMLElement>("[role=alert]");
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
        target?.focus({ preventScroll: true });
      });
    });

  return (
    <AdminCard title="Invoice details" description="Printed at the top of every invoice and packing slip.">
      <div ref={cardRef}>
        {message ? <Alert>{message}</Alert> : null}
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            id="store-name"
            label="Business name"
            required
            value={draft.name}
            maxLength={STORE_NAME_MAX}
            onChange={(event) => set({ name: event.target.value })}
            error={errors.name}
          />
          <TextInput
            id="store-trade-licence"
            label="Trade licence no."
            value={draft.tradeLicence}
            maxLength={STORE_TRADE_LICENCE_MAX}
            onChange={(event) => set({ tradeLicence: event.target.value })}
            error={errors.trade_licence}
            hint="Leave empty to leave it off the invoice."
          />
          <TextInput
            id="store-phone"
            label="Phone"
            required
            inputMode="tel"
            value={draft.phone}
            maxLength={20}
            onChange={(event) => set({ phone: event.target.value })}
            error={errors.phone}
          />
          <TextInput
            id="store-email"
            label="Email"
            required
            type="email"
            value={draft.email}
            maxLength={120}
            onChange={(event) => set({ email: event.target.value })}
            error={errors.email}
          />
          <Textarea
            id="store-address"
            label="Address"
            required
            rows={3}
            value={draft.address}
            maxLength={STORE_ADDRESS_MAX}
            onChange={(event) => set({ address: event.target.value })}
            error={errors.address}
            hint="Line breaks are kept on the invoice."
          />
          <Textarea
            id="store-invoice-note"
            label="Note under the totals"
            rows={3}
            value={draft.invoiceNote}
            maxLength={INVOICE_NOTE_MAX}
            onChange={(event) => set({ invoiceNote: event.target.value })}
            error={errors.invoice_note}
            hint={`e.g. warranty or return terms. ${draft.invoiceNote.length}/${INVOICE_NOTE_MAX}`}
          />
        </div>
        <Footer
          dirty={dirty}
          saving={saving}
          saveLabel="Save Invoice Details"
          onSave={submit}
          onReset={() => {
            setDraft(saved);
            setErrors({});
            setMessage(null);
          }}
        />
      </div>
    </AdminCard>
  );
}
