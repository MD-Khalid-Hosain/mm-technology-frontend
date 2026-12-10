"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { controlClass } from "@/components/admin/ui/fields";
import { cx } from "@/components/admin/ui/cx";
import { FACET_LABELS, facetLabel } from "@/lib/listing";
import { AddButton, IconButton, moveItem, SectionError, uid } from "./editor-ui";

const inputClass = cx(controlClass, "h-10 border-border px-3");
const areaClass = cx(controlClass, "border-border px-3 py-2 leading-relaxed");

/* ---------- Filter attributes ---------- */

export type EditableAttribute = { key: string; name: string; value: string };

export const toEditableAttributes = (attributes: Record<string, string>): EditableAttribute[] =>
  Object.entries(attributes).map(([name, value]) => ({ key: uid(), name, value }));

/** Keys the store already labels; others are allowed and shown in Title Case. */
const KNOWN_KEYS = Object.keys(FACET_LABELS).filter((key) => key !== "availability" && key !== "brand");

export function AttributesEditor({
  rows,
  onChange,
  error,
}: {
  rows: EditableAttribute[];
  onChange: (rows: EditableAttribute[]) => void;
  error?: string;
}) {
  const update = (index: number, patch: Partial<EditableAttribute>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <div>
      <SectionError id="attributes-error" message={error} />
      <datalist id="attribute-keys">
        {KNOWN_KEYS.map((key) => (
          <option key={key} value={key}>
            {FACET_LABELS[key]}
          </option>
        ))}
      </datalist>
      {rows.length > 0 ? (
        <ul className="mb-3 space-y-2">
          {rows.map((row, index) => (
            <li key={row.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2">
              <div className="min-w-0">
                <label htmlFor={`attr-${index}-key`} className="sr-only">
                  Filter {index + 1} key
                </label>
                <input
                  id={`attr-${index}-key`}
                  list="attribute-keys"
                  value={row.name}
                  onChange={(event) => update(index, { name: event.target.value.toLowerCase().replace(/[\s-]+/g, "_") })}
                  placeholder="Key, e.g. processor"
                  autoComplete="off"
                  spellCheck={false}
                  className={cx(inputClass, "font-mono text-[13px]")}
                />
                {row.name ? <p className="mt-1 truncate px-1 text-xs text-muted">Shown as “{facetLabel(row.name)}”</p> : null}
              </div>
              <div className="min-w-0">
                <label htmlFor={`attr-${index}-value`} className="sr-only">
                  {row.name ? facetLabel(row.name) : `Filter ${index + 1}`} value
                </label>
                <input
                  id={`attr-${index}-value`}
                  value={row.value}
                  onChange={(event) => update(index, { value: event.target.value })}
                  placeholder="Value, e.g. Intel Core i5"
                  className={inputClass}
                />
              </div>
              <IconButton icon={X} tone="danger" label={`Remove ${row.name || "filter"}`} onClick={() => onChange(rows.filter((_, i) => i !== index))} />
            </li>
          ))}
        </ul>
      ) : null}
      <AddButton icon={Plus} onClick={() => onChange([...rows, { key: uid(), name: "", value: "" }])}>
        Add filter value
      </AddButton>
    </div>
  );
}

/* ---------- FAQs ---------- */

export type EditableFaq = { key: string; question: string; answer: string };

export const toEditableFaqs = (faqs: { question: string; answer: string }[]): EditableFaq[] =>
  faqs.map((faq) => ({ key: uid(), ...faq }));

export function FaqEditor({
  faqs,
  onChange,
  error,
}: {
  faqs: EditableFaq[];
  onChange: (faqs: EditableFaq[]) => void;
  error?: string;
}) {
  const update = (index: number, patch: Partial<EditableFaq>) =>
    onChange(faqs.map((faq, i) => (i === index ? { ...faq, ...patch } : faq)));

  return (
    <div>
      <SectionError id="faqs-error" message={error} />
      {faqs.length > 0 ? (
        <ol className="mb-3 space-y-3">
          {faqs.map((faq, index) => (
            <li key={faq.key} className="rounded-lg border border-border p-3">
              <div className="flex items-center gap-1">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary" aria-hidden>
                  {index + 1}
                </span>
                <label htmlFor={`faq-${index}-q`} className="sr-only">
                  Question {index + 1}
                </label>
                <input
                  id={`faq-${index}-q`}
                  value={faq.question}
                  onChange={(event) => update(index, { question: event.target.value })}
                  placeholder="Question, e.g. Does it support Windows 11?"
                  className={cx(inputClass, "ml-1 min-w-0 flex-1 font-medium")}
                />
                <IconButton icon={ArrowUp} label="Move question up" disabled={index === 0} onClick={() => onChange(moveItem(faqs, index, index - 1))} />
                <IconButton icon={ArrowDown} label="Move question down" disabled={index === faqs.length - 1} onClick={() => onChange(moveItem(faqs, index, index + 1))} />
                <IconButton icon={Trash2} tone="danger" label="Remove question" onClick={() => onChange(faqs.filter((_, i) => i !== index))} />
              </div>
              <label htmlFor={`faq-${index}-a`} className="sr-only">
                Answer {index + 1}
              </label>
              <textarea
                id={`faq-${index}-a`}
                rows={2}
                value={faq.answer}
                onChange={(event) => update(index, { answer: event.target.value })}
                placeholder="Answer"
                className={cx(areaClass, "mt-2")}
              />
            </li>
          ))}
        </ol>
      ) : null}
      <AddButton icon={Plus} onClick={() => onChange([...faqs, { key: uid(), question: "", answer: "" }])}>
        Add question
      </AddButton>
    </div>
  );
}
