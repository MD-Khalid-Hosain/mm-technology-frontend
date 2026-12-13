"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ClipboardPaste, Eye, EyeOff, LayoutList, Plus, Trash2, Wand2, X } from "lucide-react";
import { SpecificationTable } from "@/components/product/ProductSections";
import { Button } from "@/components/admin/ui/Button";
import { useConfirm } from "@/components/admin/ui/ConfirmDialog";
import { controlClass, SelectControl } from "@/components/admin/ui/fields";
import { useToast } from "@/components/admin/ui/Toast";
import { cx } from "@/components/admin/ui/cx";
import type { SpecTemplate } from "@/types/admin-product";
import type { SpecGroup } from "@/types/product";
import { AddButton, IconButton, moveItem, SectionError, uid } from "./editor-ui";

export type EditableRow = { key: string; label: string; value: string };
export type EditableGroup = { key: string; title: string; rows: EditableRow[] };

export const toEditableGroups = (groups: SpecGroup[]): EditableGroup[] =>
  groups.map((group) => ({
    key: uid(),
    title: group.title,
    rows: group.rows.map((row) => ({ key: uid(), label: row.label, value: row.value })),
  }));

/** What gets saved: rows without a value are left out, then empty groups. */
export const toSpecGroups = (groups: EditableGroup[]): SpecGroup[] =>
  groups
    .map((group) => ({
      title: group.title.trim(),
      rows: group.rows
        .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
        .filter((row) => row.value),
    }))
    .filter((group) => group.rows.length > 0);

/** Template for a category path ("components/ssd"): the deepest matching slug wins. */
export function suggestTemplate(templates: SpecTemplate[], categoryPath: string | undefined): SpecTemplate | undefined {
  const segments = categoryPath?.split("/") ?? [];
  for (let i = segments.length - 1; i >= 0; i--) {
    const match = templates.find((template) => template.categorySlugs.includes(segments[i]));
    if (match) {
      return match;
    }
  }
  return undefined;
}

/** Adds the template's groups and labels that are missing; existing rows are never changed. */
function mergeTemplate(groups: EditableGroup[], template: SpecTemplate): { groups: EditableGroup[]; added: number } {
  let added = 0;
  const next = groups.map((group) => ({ ...group, rows: [...group.rows] }));
  for (const templateGroup of template.groups) {
    let group = next.find((g) => g.title.trim().toLowerCase() === templateGroup.title.toLowerCase());
    if (!group) {
      group = { key: uid(), title: templateGroup.title, rows: [] };
      next.push(group);
    }
    for (const label of templateGroup.labels) {
      if (!group.rows.some((row) => row.label.trim().toLowerCase() === label.toLowerCase())) {
        group.rows.push({ key: uid(), label, value: "" });
        added++;
      }
    }
  }
  return { groups: next, added };
}

/**
 * Pasted text → groups. "Label: value" or "Label<Tab>value" lines become rows;
 * a line without either starts a new group (e.g. "Processor").
 */
function parsePasted(text: string): EditableGroup[] {
  const groups: EditableGroup[] = [];
  let current: EditableGroup | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(/^([^:\t]{1,80}?)\s*(?:\t+|:\s+|:$)\s*(.*)$/);
    if (match && match[2]) {
      if (!current) {
        current = { key: uid(), title: "General", rows: [] };
        groups.push(current);
      }
      current.rows.push({ key: uid(), label: match[1].trim(), value: match[2].trim() });
    } else {
      current = { key: uid(), title: line.replace(/:$/, ""), rows: [] };
      groups.push(current);
    }
  }
  return groups.filter((group) => group.rows.length > 0);
}

function mergeGroups(groups: EditableGroup[], incoming: EditableGroup[]): EditableGroup[] {
  const next = groups.map((group) => ({ ...group, rows: [...group.rows] }));
  for (const group of incoming) {
    const existing = next.find((g) => g.title.trim().toLowerCase() === group.title.toLowerCase());
    if (!existing) {
      next.push(group);
      continue;
    }
    for (const row of group.rows) {
      const same = existing.rows.find((r) => r.label.trim().toLowerCase() === row.label.toLowerCase());
      if (same) {
        same.value = row.value;
      } else {
        existing.rows.push(row);
      }
    }
  }
  return next;
}

const inputClass = cx(controlClass, "h-10 border-border px-3");

/**
 * Specification groups (Processor, Display…) each holding label/value rows,
 * as shown in the product page "Specification" table.
 */
export function SpecificationsEditor({
  groups,
  onChange,
  templates,
  categoryPath,
  error,
}: {
  groups: EditableGroup[];
  onChange: (groups: EditableGroup[]) => void;
  templates: SpecTemplate[];
  categoryPath?: string;
  error?: string;
}) {
  const confirm = useConfirm();
  const toast = useToast();
  const suggested = suggestTemplate(templates, categoryPath) ?? templates.find((t) => t.id === "general");
  const [templateId, setTemplateId] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [preview, setPreview] = useState(false);

  const chosen = templates.find((t) => t.id === (templateId || suggested?.id));

  const applyTemplate = () => {
    if (!chosen) return;
    const result = mergeTemplate(groups, chosen);
    onChange(result.groups);
    toast.info(
      result.added > 0 ? `${chosen.name} template added` : "Nothing to add",
      result.added > 0 ? `${result.added} rows ready for values. Rows left empty are not saved.` : "Every row of this template is already here.",
    );
  };

  const applyPaste = () => {
    const parsed = parsePasted(pasteText);
    if (parsed.length === 0) {
      toast.error("No rows found", "Use one “Label: value” per line, with group names on their own line.");
      return;
    }
    onChange(mergeGroups(groups, parsed));
    toast.success(`${parsed.reduce((n, g) => n + g.rows.length, 0)} rows added`);
    setPasteText("");
    setPasteOpen(false);
  };

  const updateGroup = (index: number, patch: Partial<EditableGroup>) =>
    onChange(groups.map((group, i) => (i === index ? { ...group, ...patch } : group)));
  const updateRow = (groupIndex: number, rowIndex: number, patch: Partial<EditableRow>) =>
    updateGroup(groupIndex, {
      rows: groups[groupIndex].rows.map((row, i) => (i === rowIndex ? { ...row, ...patch } : row)),
    });

  const removeGroup = async (index: number) => {
    const group = groups[index];
    const filled = group.rows.filter((row) => row.value.trim()).length;
    if (
      filled > 0 &&
      !(await confirm({
        title: `Remove “${group.title || "Untitled group"}”?`,
        description: `Its ${filled} filled ${filled === 1 ? "row" : "rows"} will be removed too.`,
        confirmLabel: "Remove",
        danger: true,
      }))
    ) {
      return;
    }
    onChange(groups.filter((_, i) => i !== index));
  };

  const saved = toSpecGroups(groups);
  const filledRows = saved.reduce((n, group) => n + group.rows.length, 0);

  return (
    <div>
      <SectionError id="specifications-error" message={error} />

      {/* Paste / Preview move to a second line when the template picker needs the room. */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background/60 p-3">
        <div className="flex min-w-0 grow basis-[22rem] items-center gap-2">
          <Wand2 className="hidden h-4 w-4 shrink-0 text-primary sm:block" strokeWidth={2.25} aria-hidden />
          <SelectControl
            aria-label="Specification template"
            value={templateId || suggested?.id || ""}
            onChange={(event) => setTemplateId(event.target.value)}
            options={templates.map((t) => ({
              value: t.id,
              label: t.id === suggested?.id ? `${t.name} (suggested)` : t.name,
            }))}
            className="min-w-0 flex-1 sm:min-w-52"
          />
          <Button variant="secondary" onClick={applyTemplate} disabled={!chosen} className="shrink-0">
            Add template
          </Button>
        </div>
        <div className="flex grow gap-2 sm:grow-0">
          <Button variant="ghost" icon={ClipboardPaste} onClick={() => setPasteOpen((open) => !open)} aria-expanded={pasteOpen} className="flex-1 sm:flex-none">
            Paste
          </Button>
          <Button
            variant="ghost"
            icon={preview ? EyeOff : Eye}
            onClick={() => setPreview((value) => !value)}
            aria-pressed={preview}
            className="flex-1 sm:flex-none"
          >
            {preview ? "Hide preview" : "Preview"}
          </Button>
        </div>
      </div>

      {pasteOpen ? (
        <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-3">
          <label htmlFor="spec-paste" className="text-sm font-semibold text-foreground">
            Paste specifications
          </label>
          <p id="spec-paste-hint" className="mt-0.5 text-xs text-muted">
            One “Label: value” (or label, Tab, value) per line. A line on its own starts a group, e.g. “Display”.
            Matching labels are updated; the rest are added.
          </p>
          <textarea
            id="spec-paste"
            rows={6}
            value={pasteText}
            onChange={(event) => setPasteText(event.target.value)}
            aria-describedby="spec-paste-hint"
            placeholder={"Processor\nProcessor Model: Intel Core i5-1335U\nCores / Threads: 10 / 12\nDisplay\nScreen Size: 15.6 inch"}
            className={cx(controlClass, "mt-2 border-border px-3 py-2 font-mono text-[13px]")}
          />
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPasteOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={applyPaste} disabled={!pasteText.trim()}>
              Add rows
            </Button>
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            Preview · as shown on the product page
          </p>
          {saved.length > 0 ? (
            <SpecificationTable groups={saved} />
          ) : (
            <p className="rounded border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
              Fill in some values to see the table.
            </p>
          )}
        </div>
      ) : null}

      {groups.length === 0 ? (
        <div className="mb-3 flex flex-col items-center rounded-lg border border-dashed border-border px-4 py-8 text-center">
          <LayoutList className="h-8 w-8 text-muted" strokeWidth={1.5} aria-hidden />
          <p className="mt-2 text-sm font-semibold text-foreground">No specifications yet</p>
          <p className="mt-0.5 max-w-sm text-sm text-muted">
            Add the {suggested?.name ?? "suggested"} template to get the usual groups and labels, or add a group yourself.
          </p>
        </div>
      ) : (
        <ol className="space-y-3">
          {groups.map((group, groupIndex) => {
            const titleId = `spec-${groupIndex}-title`;
            return (
              <li key={group.key} className="rounded-lg border border-border bg-white">
                <div className="flex items-center gap-1 border-b border-border bg-background/70 px-2 py-2 sm:px-3">
                  <label htmlFor={titleId} className="sr-only">
                    Group {groupIndex + 1} title
                  </label>
                  <input
                    id={titleId}
                    value={group.title}
                    onChange={(event) => updateGroup(groupIndex, { title: event.target.value })}
                    placeholder="Group title, e.g. Processor"
                    className={cx(inputClass, "min-w-0 flex-1 bg-white font-semibold")}
                  />
                  <IconButton icon={ArrowUp} label={`Move ${group.title || "group"} up`} disabled={groupIndex === 0} onClick={() => onChange(moveItem(groups, groupIndex, groupIndex - 1))} />
                  <IconButton icon={ArrowDown} label={`Move ${group.title || "group"} down`} disabled={groupIndex === groups.length - 1} onClick={() => onChange(moveItem(groups, groupIndex, groupIndex + 1))} />
                  <IconButton icon={Trash2} tone="danger" label={`Remove ${group.title || "group"}`} onClick={() => removeGroup(groupIndex)} />
                </div>

                <div className="p-2 sm:p-3">
                  {group.rows.length > 0 ? (
                    <div className="mb-1 hidden grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted sm:grid">
                      <span>Label</span>
                      <span>Value</span>
                      <span className="w-[108px]" />
                    </div>
                  ) : null}
                  <ul className="space-y-2">
                    {group.rows.map((row, rowIndex) => {
                      const base = `spec-${groupIndex}-${rowIndex}`;
                      const lines = Math.min(4, Math.max(1, row.value.split("\n").length));
                      return (
                        <li
                          key={row.key}
                          className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-md border border-border p-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] sm:border-0 sm:p-0"
                        >
                          <div className="min-w-0">
                            <label htmlFor={`${base}-label`} className="sr-only">
                              {group.title || "Group"} row {rowIndex + 1} label
                            </label>
                            <input
                              id={`${base}-label`}
                              value={row.label}
                              onChange={(event) => updateRow(groupIndex, rowIndex, { label: event.target.value })}
                              placeholder="Label, e.g. Processor Model"
                              className={cx(inputClass, "text-muted focus:text-foreground")}
                            />
                          </div>
                          <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:row-start-auto">
                            <label htmlFor={`${base}-value`} className="sr-only">
                              {row.label || `Row ${rowIndex + 1}`} value
                            </label>
                            <textarea
                              id={`${base}-value`}
                              rows={lines}
                              value={row.value}
                              onChange={(event) => updateRow(groupIndex, rowIndex, { value: event.target.value })}
                              placeholder={row.label ? "Value" : "Value, e.g. Intel Core i5-1335U"}
                              className={cx(controlClass, "min-h-10 resize-y border-border px-3 py-[9px] leading-snug")}
                            />
                          </div>
                          <div className="col-start-2 row-start-1 flex items-start sm:col-start-auto sm:row-start-auto">
                            <IconButton icon={ArrowUp} label={`Move ${row.label || "row"} up`} disabled={rowIndex === 0} onClick={() => updateGroup(groupIndex, { rows: moveItem(group.rows, rowIndex, rowIndex - 1) })} />
                            <IconButton icon={ArrowDown} label={`Move ${row.label || "row"} down`} disabled={rowIndex === group.rows.length - 1} onClick={() => updateGroup(groupIndex, { rows: moveItem(group.rows, rowIndex, rowIndex + 1) })} />
                            <IconButton icon={X} tone="danger" label={`Remove ${row.label || "row"}`} onClick={() => updateGroup(groupIndex, { rows: group.rows.filter((_, i) => i !== rowIndex) })} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    type="button"
                    onClick={() => updateGroup(groupIndex, { rows: [...group.rows, { key: uid(), label: "", value: "" }] })}
                    className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                    Add row
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-3">
        <AddButton icon={Plus} onClick={() => onChange([...groups, { key: uid(), title: "", rows: [{ key: uid(), label: "", value: "" }] }])}>
          Add group
        </AddButton>
      </div>
      <p className="mt-2 text-xs text-muted">
        {filledRows} {filledRows === 1 ? "row" : "rows"} with values in {saved.length} {saved.length === 1 ? "group" : "groups"}.
        Rows left without a value are not saved.
      </p>
    </div>
  );
}
