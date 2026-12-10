"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { cx } from "./cx";

type HeadingLevel = 2 | 3 | 4;

type Props = {
  id: string;
  label: string;
  /** Initial HTML; the editor keeps its own state afterwards (remount with a new `key` to replace it). */
  value: string;
  /** HTML on every change, "" when the editor is empty. */
  onChange: (html: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  error?: string;
  /** Levels offered as "Heading" and "Subheading" (match the page's outline). */
  headingLevels?: [HeadingLevel, HeadingLevel];
  /** Extra controls at the right end of the toolbar. */
  toolbarExtra?: ReactNode;
  minHeight?: string;
  /** Keep the label for screen readers only (when the card title already says it). */
  hideLabel?: boolean;
};

/** "mmtechnology.com.bd/x" → "https://mmtechnology.com.bd/x"; store paths and mailto/tel stay as typed. */
function normaliseHref(raw: string): string {
  const href = raw.trim();
  if (!href || /^(https?:|mailto:|tel:|\/)/i.test(href)) {
    return href;
  }
  return `https://${href}`;
}

function ToolButton({
  icon: Icon,
  label,
  shortcut,
  active,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()} // keep the editor selection
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      title={shortcut ? `${label} (${shortcut})` : label}
      className={cx(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded transition-colors disabled:pointer-events-none disabled:opacity-35",
        active ? "bg-primary/10 text-primary" : "text-muted hover:bg-background hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden />
    </button>
  );
}

const Divider = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;

function Toolbar({
  editor,
  headingLevels,
  onLink,
  linkOpen,
  extra,
}: {
  editor: Editor;
  headingLevels: [HeadingLevel, HeadingLevel];
  onLink: () => void;
  linkOpen: boolean;
  extra?: ReactNode;
}) {
  const [main, sub] = headingLevels;
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive("heading", { level: main }) ? "h1" : e.isActive("heading", { level: sub }) ? "h2" : "p",
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b border-border bg-background/60 px-1.5 py-1">
      <select
        aria-label="Text style"
        value={state.block}
        onChange={(event) => {
          const value = event.target.value;
          if (value === "p") chain().setParagraph().run();
          else chain().setHeading({ level: value === "h1" ? main : sub }).run();
        }}
        className="mr-1 h-8 rounded border border-border bg-white px-2 text-sm text-foreground outline-none focus:border-primary"
      >
        <option value="p">Paragraph</option>
        <option value="h1">Heading</option>
        <option value="h2">Subheading</option>
      </select>
      <ToolButton icon={Bold} label="Bold" shortcut="Ctrl+B" active={state.bold} onClick={() => chain().toggleBold().run()} />
      <ToolButton icon={Italic} label="Italic" shortcut="Ctrl+I" active={state.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolButton icon={Underline} label="Underline" shortcut="Ctrl+U" active={state.underline} onClick={() => chain().toggleUnderline().run()} />
      <ToolButton icon={Strikethrough} label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()} />
      <Divider />
      <ToolButton icon={List} label="Bulleted list" active={state.bullet} onClick={() => chain().toggleBulletList().run()} />
      <ToolButton icon={ListOrdered} label="Numbered list" active={state.ordered} onClick={() => chain().toggleOrderedList().run()} />
      <ToolButton icon={Quote} label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()} />
      <ToolButton icon={Minus} label="Divider line" onClick={() => chain().setHorizontalRule().run()} />
      <Divider />
      <ToolButton icon={Link2} label={state.link ? "Edit link" : "Add link"} shortcut="Ctrl+K" active={state.link || linkOpen} onClick={onLink} />
      <ToolButton icon={Link2Off} label="Remove link" disabled={!state.link} onClick={() => chain().extendMarkRange("link").unsetLink().run()} />
      <ToolButton icon={RemoveFormatting} label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()} />
      <Divider />
      <ToolButton icon={Undo2} label="Undo" shortcut="Ctrl+Z" disabled={!state.canUndo} onClick={() => chain().undo().run()} />
      <ToolButton icon={Redo2} label="Redo" shortcut="Ctrl+Shift+Z" disabled={!state.canRedo} onClick={() => chain().redo().run()} />
      {extra ? <div className="ml-auto flex items-center gap-1 pl-1">{extra}</div> : null}
    </div>
  );
}

/**
 * Rich text field (Tiptap). Produces the HTML subset the store allows:
 * paragraphs, two heading levels, bold/italic/underline/strike, lists, quote,
 * divider and links. The editable area uses the store's rich-text styles.
 */
export function RichTextEditor({
  id,
  label,
  value,
  onChange,
  placeholder = "Start writing…",
  hint,
  error,
  headingLevels = [3, 4],
  toolbarExtra,
  minHeight = "12rem",
  hideLabel = false,
}: Props) {
  const labelId = useId();
  const messageId = `${id}-message`;
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const linkInput = useRef<HTMLInputElement>(null);

  const openLink = (editor: Editor) => {
    setHref(editor.getAttributes("link").href ?? "");
    setLinkOpen(true);
    requestAnimationFrame(() => linkInput.current?.focus());
  };

  // Latest callbacks for the editor's handlers, which are created once.
  const onChangeRef = useRef(onChange);
  const editorRef = useRef<Editor | null>(null);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: headingLevels },
        code: false,
        codeBlock: false,
        // The store decides target/rel when it shows the page (src/lib/rich-text.ts).
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          enableClickSelection: true,
          HTMLAttributes: { target: null, rel: null },
        },
        // No forced empty paragraph at the end (it would be saved as blank space).
        trailingNode: false,
      }),
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        class: "rich-text rich-text-body px-3.5 py-3 outline-none",
        style: `min-height: ${minHeight}`,
      },
      handleKeyDown: (_view, event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          if (editorRef.current) openLink(editorRef.current);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: e }) => onChangeRef.current(e.isEmpty ? "" : e.getHTML()),
  });

  // Keep the shortcut handler's editor and the error/hint wiring current.
  useEffect(() => {
    editorRef.current = editor;
    const dom = editor?.view.dom;
    if (!dom) return;
    if (error) dom.setAttribute("aria-invalid", "true");
    else dom.removeAttribute("aria-invalid");
    if (error || hint) dom.setAttribute("aria-describedby", messageId);
    else dom.removeAttribute("aria-describedby");
  }, [editor, error, hint, messageId]);

  const applyLink = () => {
    if (!editor) return;
    const url = normaliseHref(href);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (url) chain.setLink({ href: url }).run();
    else chain.unsetLink().run();
    setLinkOpen(false);
  };

  const words = editor?.storage.characterCount.words() ?? 0;

  return (
    <div>
      <p id={labelId} className={hideLabel ? "sr-only" : "mb-1.5 text-sm font-semibold text-foreground"}>
        {label}
      </p>
      <div
        className={cx(
          "overflow-hidden rounded-md border bg-white transition-shadow focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25",
          error ? "border-danger" : "border-border",
        )}
      >
        {editor ? (
          <Toolbar editor={editor} headingLevels={headingLevels} onLink={() => openLink(editor)} linkOpen={linkOpen} extra={toolbarExtra} />
        ) : (
          <div className="h-[41px] border-b border-border bg-background/60" aria-hidden />
        )}
        {linkOpen ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-primary/5 px-2 py-2">
            <label htmlFor={`${id}-link`} className="text-xs font-semibold text-foreground">
              Link
            </label>
            <input
              ref={linkInput}
              id={`${id}-link`}
              value={href}
              onChange={(event) => setHref(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyLink();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setLinkOpen(false);
                  editor?.commands.focus();
                }
              }}
              placeholder="/laptop or https://…"
              spellCheck={false}
              className="h-8 min-w-0 flex-1 rounded border border-border bg-white px-2.5 text-sm outline-none focus:border-primary"
            />
            <button type="button" onClick={applyLink} className="h-8 rounded bg-primary px-3 text-sm font-semibold text-white hover:bg-navy">
              Apply
            </button>
            <button
              type="button"
              onClick={() => {
                setLinkOpen(false);
                editor?.commands.focus();
              }}
              className="h-8 rounded px-2 text-sm font-medium text-muted hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        ) : null}
        {editor ? (
          <EditorContent editor={editor} />
        ) : (
          <div className="px-3.5 py-3" style={{ minHeight }} aria-hidden>
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-background motion-reduce:animate-none" />
          </div>
        )}
        <div className="flex justify-end border-t border-border px-3 py-1 text-[11px] text-muted" aria-hidden>
          {words} {words === 1 ? "word" : "words"}
        </div>
      </div>
      {error ? (
        <p id={messageId} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <div id={messageId} className="mt-1.5 text-xs text-muted">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
