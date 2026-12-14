"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { controlClass, Field, type SelectOption } from "./fields";
import { cx } from "./cx";
import { usePopover } from "./use-popover";

const words = (value: string) => value.toLowerCase().split(/\s+/).filter(Boolean);

/**
 * A select with a search box, for long lists such as categories. The value is
 * posted through a hidden input named `name`. Labels may hold a path
 * ("Laptop › Gaming Laptop"): the last part is shown strongest.
 */
export function SearchableSelect({
  id,
  name,
  label,
  hint,
  error,
  required,
  className,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyText = "Nothing matches",
  options,
  value,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Shown above the quoted query when no option matches. */
  emptyText?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { open, setOpen, close, rootRef, triggerRef, onBlur } = usePopover();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const selected = options.find((option) => option.value === value);
  const matches = useMemo(() => {
    const terms = words(query);
    return terms.length
      ? options.filter((option) => {
          const text = option.label.toLowerCase();
          return terms.every((term) => text.includes(term));
        })
      : options;
  }, [options, query]);

  const openList = () => {
    setQuery("");
    setActiveIndex(Math.max(0, options.findIndex((option) => option.value === value)));
    setOpen(true);
  };

  useEffect(() => {
    if (open) {
      searchRef.current?.focus();
    }
  }, [open]);

  // Keep the highlighted option in view while moving with the keyboard.
  useEffect(() => {
    if (open && activeIndex >= 0) {
      listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex]);

  const choose = (option: SelectOption) => {
    onChange(option.value);
    close(true);
  };

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = matches.length - 1;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index >= last ? 0 : index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? last : index - 1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : last);
    } else if (event.key === "Enter") {
      // Never submit the product form from the search box.
      event.preventDefault();
      const option = matches[activeIndex];
      if (option) {
        choose(option);
      }
    } else if (event.key === "Tab") {
      close();
    }
  };

  const messageId = error || hint ? `${id}-message` : undefined;

  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div ref={rootRef} className="relative" onBlur={onBlur}>
        <input type="hidden" name={name} value={value} />
        <button
          ref={triggerRef}
          id={id}
          type="button"
          onClick={() => (open ? close() : openList())}
          onKeyDown={(event) => {
            if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              openList();
            }
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-describedby={messageId}
          // A button can't be aria-invalid; forms find the first error by data-form-error.
          data-form-error={error ? "" : undefined}
          className={cx(
            controlClass,
            "flex h-10 items-center pl-3.5 pr-9 text-left",
            error ? "border-danger" : "border-border",
            open && "border-primary ring-2 ring-primary/25",
          )}
        >
          <span className={cx("min-w-0 truncate", !selected && "text-muted/65")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown
            className={cx(
              "pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted transition-transform motion-reduce:transition-none",
              open && "rotate-180",
            )}
            strokeWidth={2.25}
            aria-hidden
          />
        </button>

        {open ? (
          <div className="absolute inset-x-0 top-full z-40 mt-1.5 animate-drop-in overflow-hidden rounded-lg border border-border bg-white shadow-xl motion-reduce:animate-none">
            <div className="relative border-b border-border p-2">
              <Search
                className="pointer-events-none absolute left-4.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                strokeWidth={2.25}
                aria-hidden
              />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(event) => {
                  // Typing a search is not a change to the form.
                  event.stopPropagation();
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onSearchKeyDown}
                placeholder={searchPlaceholder}
                autoComplete="off"
                spellCheck={false}
                role="combobox"
                aria-label={`Search ${label.toLowerCase()}`}
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={listboxId}
                aria-activedescendant={matches[activeIndex] ? optionId(activeIndex) : undefined}
                className={cx(controlClass, "h-9 border-border pl-9 pr-3")}
              />
            </div>
            <ul
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-label={label}
              className="max-h-72 overflow-y-auto overscroll-contain py-1"
            >
              {matches.map((option, index) => {
                const parts = option.label.split(" › ");
                const own = parts.pop();
                const isSelected = option.value === value;
                return (
                  <li
                    key={option.value}
                    id={optionId(index)}
                    data-index={index}
                    role="option"
                    aria-selected={isSelected}
                    // Keep focus in the search box; choose on click.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                    onPointerMove={() => setActiveIndex(index)}
                    className={cx(
                      "flex cursor-pointer items-center gap-2 px-3 py-2 text-sm",
                      index === activeIndex ? "bg-primary/8" : "",
                      isSelected ? "font-semibold text-primary" : "text-foreground",
                    )}
                  >
                    <span className="min-w-0 flex-1 break-words">
                      {parts.length ? <span className="text-muted">{parts.join(" › ")} › </span> : null}
                      {own}
                    </span>
                    {isSelected ? <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
                  </li>
                );
              })}
            </ul>
            {matches.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted" role="status">
                {emptyText} “{query.trim()}”.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </Field>
  );
}
