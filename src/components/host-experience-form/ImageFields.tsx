import { useId, useRef, type ChangeEvent } from "react";
import { Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_IMAGE_ACCEPT,
  MAX_GALLERY_PHOTOS,
  validateImageFile,
} from "@/lib/experienceForm";
import { FieldError } from "./FieldError";

/**
 * Reads the picked file, resets the input (so the same file can be picked
 * again after removing it) and rejects files the backend would refuse.
 */
function takeImage(e: ChangeEvent<HTMLInputElement>): File | null {
  const file = e.target.files?.[0] ?? null;
  e.target.value = "";
  if (!file) return null;
  const problem = validateImageFile(file);
  if (problem) {
    toast.error(problem);
    return null;
  }
  return file;
}

/**
 * U-H4 / U-M5: required cover photo. The drop zone is a real button, so it is
 * reachable by keyboard and screen readers; the remove button is always
 * visible (touch has no hover) and labelled.
 */
export function CoverImageField({
  previewUrl,
  onPick,
  onRemove,
  error,
  required = false,
}: {
  previewUrl: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  error?: string;
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  return (
    <div id="field-cover">
      {previewUrl ? (
        <div className="relative rounded-2xl overflow-hidden aspect-video border border-outline-variant/20 dark:border-night-700">
          <img src={previewUrl} alt="Cover photo preview" className="w-full h-full object-cover" />
          <span className="absolute top-3 left-3 bg-primary text-white text-[10px] font-bold px-2 py-1 rounded-full">
            Cover Image
          </span>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove cover photo"
            className="absolute top-3 right-3 bg-white/90 dark:bg-night-800/90 text-error rounded-full px-4 py-2 text-xs font-bold flex items-center gap-1.5 shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Remove Cover
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          className={cn(
            "w-full block relative border-2 border-dashed border-outline-variant/50 dark:border-night-600 rounded-2xl p-12 text-center hover:border-primary/40 dark:hover:border-mint-400/40 hover:bg-primary/3 dark:hover:bg-mint-400/10 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
            error && "border-red-500 bg-red-50/20 dark:bg-red-950/20 hover:border-red-500",
          )}
        >
          <Upload className="h-10 w-10 text-primary dark:text-mint-400 mx-auto mb-3 opacity-60" aria-hidden />
          <span className="block text-base font-headline font-bold text-primary dark:text-mint-400">
            Upload Cover Image {required && <span className="text-error">*</span>}
          </span>
          <span className="block text-sm text-on-surface-variant dark:text-night-400 mt-1">
            Required · Recommended: 1600×900px, JPG, PNG or WEBP, up to 5 MB
          </span>
          <span className="inline-block mt-3 px-4 py-1.5 bg-primary/10 dark:bg-mint-400/15 text-primary dark:text-mint-400 rounded-full text-xs font-semibold">
            Browse files
          </span>
        </button>
      )}
      <FieldError id={errorId} message={error} />
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ACCEPT}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = takeImage(e);
          if (file) onPick(file);
        }}
      />
    </div>
  );
}

export interface GalleryItem {
  key: string;
  url: string;
}

/** U-M5: additional photos, with labelled remove buttons that work on touch. */
export function GalleryField({
  items,
  onAdd,
  onRemove,
  note = "(up to 5)",
}: {
  items: ReadonlyArray<GalleryItem>;
  onAdd: (file: File) => void;
  onRemove: (index: number) => void;
  note?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();

  return (
    <div role="group" aria-labelledby={headingId}>
      <p id={headingId} className="text-xs font-semibold text-on-surface-variant dark:text-night-400 mb-3">
        Additional Photos <span className="font-normal">{note}</span>
      </p>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {items.map((item, i) => (
          <div
            key={item.key}
            className="aspect-square rounded-xl overflow-hidden relative border border-outline-variant/10 dark:border-night-700"
          >
            <img src={item.url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute top-1.5 right-1.5 bg-white/90 dark:bg-night-800/90 rounded-full p-1.5 shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-3 w-3 text-error" aria-hidden />
            </button>
          </div>
        ))}
        {items.length < MAX_GALLERY_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="aspect-square rounded-xl border-2 border-dashed border-outline-variant/40 dark:border-night-600 flex flex-col items-center justify-center text-on-surface-variant dark:text-night-500 hover:border-primary/40 dark:hover:border-mint-400/30 hover:bg-primary/3 dark:hover:bg-mint-400/10 transition-all cursor-pointer gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <Plus className="h-5 w-5" aria-hidden />
            <span className="text-[10px] font-semibold">Add photo</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ACCEPT}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = takeImage(e);
          if (file && items.length < MAX_GALLERY_PHOTOS) onAdd(file);
        }}
      />
    </div>
  );
}
