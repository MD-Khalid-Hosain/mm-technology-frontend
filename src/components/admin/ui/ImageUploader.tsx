"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Star, Trash2, UploadCloud } from "lucide-react";
import { cx } from "./cx";

export type UploadImage = {
  id: string;
  /** Object URL for a new file, or the stored image URL. */
  url: string;
  name: string;
  /** Present for images picked in this session (not yet uploaded). */
  file?: File;
};

type Props = {
  label: string;
  /** Images already saved (edit screens). */
  defaultImages?: UploadImage[];
  max?: number;
  maxSizeMb?: number;
  accept?: string[];
  hint?: string;
  /** Server-side error for the whole gallery. */
  error?: string;
  /** Every change, in display order; the first image is the main one. */
  onChange?: (images: UploadImage[]) => void;
};

const DEFAULT_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Product gallery picker: drop or browse, preview grid, remove, reorder by
 * dragging or with the arrow buttons, and "Set as main" (first position).
 * Uploading is left to the form that owns it (A1 posts the files to Laravel).
 */
export function ImageUploader({
  label,
  defaultImages = [],
  max = 8,
  maxSizeMb = 2,
  accept = DEFAULT_TYPES,
  hint,
  error,
  onChange,
}: Props) {
  const inputId = useId();
  const [images, setImages] = useState<UploadImage[]>(defaultImages);
  const [errors, setErrors] = useState<string[]>([]);
  const [dropping, setDropping] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);

  // Object URLs are revoked when an image is removed and when the uploader unmounts.
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(
    () => () => imagesRef.current.forEach((image) => image.file && URL.revokeObjectURL(image.url)),
    [],
  );

  const update = (next: UploadImage[]) => {
    setImages(next);
    onChange?.(next);
  };

  const typeLabel = accept.map((type) => type.replace("image/", "").toUpperCase()).join(", ");

  const addFiles = (files: FileList | File[]) => {
    const problems: string[] = [];
    const added: UploadImage[] = [];
    for (const file of Array.from(files)) {
      if (!accept.includes(file.type)) {
        problems.push(`${file.name}: use ${typeLabel}.`);
      } else if (file.size > maxSizeMb * 1024 * 1024) {
        problems.push(`${file.name}: larger than ${maxSizeMb} MB.`);
      } else if (images.length + added.length >= max) {
        problems.push(`Only ${max} images allowed; ${file.name} was not added.`);
      } else {
        added.push({ id: `new-${nextId.current++}`, url: URL.createObjectURL(file), name: file.name, file });
      }
    }
    setErrors(problems);
    if (added.length > 0) {
      update([...images, ...added]);
    }
  };

  const remove = (index: number) => {
    const image = images[index];
    if (image.file) {
      URL.revokeObjectURL(image.url);
    }
    update(images.filter((_, i) => i !== index));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) {
      return;
    }
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update(next);
  };

  const onDropZone = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDropping(false);
    if (event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  };

  const full = images.length >= max;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="text-sm font-semibold text-foreground">
          {label}
        </label>
        <span className="text-xs text-muted">
          {images.length} / {max}
        </span>
      </div>

      <div
        onDragOver={(event) => {
          if (dragIndex === null && event.dataTransfer.types.includes("Files")) {
            event.preventDefault();
            setDropping(true);
          }
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDropZone}
        className={cx(
          "flex flex-col items-center rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors",
          dropping ? "border-primary bg-primary/5" : "border-border bg-background/50",
          full && "opacity-60",
        )}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-primary shadow-sm">
          <UploadCloud className="h-5 w-5" strokeWidth={2} aria-hidden />
        </span>
        <p className="mt-3 text-sm text-foreground">
          <span className="hidden sm:inline">Drag images here or </span>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={full}
            className="font-semibold text-primary hover:underline disabled:pointer-events-none"
          >
            <span className="sm:hidden">Choose images</span>
            <span className="hidden sm:inline">browse</span>
          </button>
        </p>
        <p id={`${inputId}-hint`} className="mt-1 text-xs text-muted">
          {hint ?? `${typeLabel} up to ${maxSizeMb} MB each. The first image is the main product photo.`}
        </p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={accept.join(",")}
          aria-describedby={error ? `${inputId}-hint ${inputId}-error` : `${inputId}-hint`}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            if (event.target.files) {
              addFiles(event.target.files);
            }
            event.target.value = "";
          }}
        />
      </div>

      {error ? (
        <p id={`${inputId}-error`} data-form-error tabIndex={-1} className="mt-2 text-xs font-medium text-danger outline-none">
          {error}
        </p>
      ) : null}
      {errors.length > 0 ? (
        <ul role="alert" className="mt-2 space-y-0.5 text-xs font-medium text-danger">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      {images.length > 0 ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label={`${label}, in display order`}>
          {images.map((image, index) => (
            <li
              key={image.id}
              draggable
              onDragStart={(event) => {
                setDragIndex(index);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(event) => {
                if (dragIndex !== null) {
                  event.preventDefault();
                }
              }}
              onDrop={(event) => {
                if (dragIndex !== null) {
                  event.preventDefault();
                  event.stopPropagation();
                  move(dragIndex, index);
                  setDragIndex(null);
                }
              }}
              onDragEnd={() => setDragIndex(null)}
              className={cx(
                "group relative overflow-hidden rounded-lg border bg-white",
                index === 0 ? "border-primary ring-1 ring-primary" : "border-border",
                dragIndex === index && "opacity-50",
              )}
            >
              <div className="aspect-square cursor-grab bg-background active:cursor-grabbing">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URLs */}
                <img src={image.url} alt="" className="h-full w-full object-contain p-2" />
              </div>
              {index === 0 ? (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  <Star className="h-3 w-3 fill-current" aria-hidden />
                  Main
                </span>
              ) : null}
              <div className="flex items-center gap-0.5 border-t border-border px-1.5 py-1">
                <p className="sr-only">
                  Image {index + 1}: {image.name}
                </p>
                <button
                  type="button"
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  aria-label={`Move ${image.name} earlier`}
                  className="flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-background hover:text-foreground disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, index + 1)}
                  disabled={index === images.length - 1}
                  aria-label={`Move ${image.name} later`}
                  className="flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-background hover:text-foreground disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                </button>
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() => move(index, 0)}
                    aria-label={`Set ${image.name} as main image`}
                    title="Set as main"
                    className="flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-background hover:text-primary"
                  >
                    <Star className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => remove(index)}
                  aria-label={`Remove ${image.name}`}
                  className="ml-auto flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-danger/5 hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden />
                </button>
              </div>
            </li>
          ))}
          {!full ? (
            <li>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border text-sm font-medium text-muted transition-colors hover:border-primary hover:text-primary"
              >
                <ImagePlus className="h-6 w-6" strokeWidth={1.75} aria-hidden />
                Add image
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
