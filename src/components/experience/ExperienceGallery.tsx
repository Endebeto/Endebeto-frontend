import { useState, useEffect, useCallback, useId } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useModalA11y } from "@/hooks/useModalA11y";

/* ─── helpers ─────────────────────────────────────────────── */

const GALLERY_PREVIEW_MAX = 5;

/** Cover first, then gallery URLs, deduped in order */
export function buildGalleryUrls(imageCover: string, images?: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of [imageCover, ...(images ?? [])]) {
    if (!u || seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return out;
}

/** Up to five cover-page photos. The lightbox keeps access to the full gallery. */
export function getGalleryPreviewSlots(urls: string[]) {
  return urls
    .slice(0, GALLERY_PREVIEW_MAX)
    .map((src, imageIndex) => ({ imageIndex, src }));
}

interface ExperiencePhotoFrameProps {
  src: string;
  alt?: string;
  loading?: "eager" | "lazy";
}

/** Keeps the complete photo visible over a blurred fill when aspect ratios differ. */
export function ExperiencePhotoFrame({
  src,
  alt = "",
  loading = "lazy",
}: ExperiencePhotoFrameProps) {
  return (
    <div className="relative isolate h-full w-full overflow-hidden bg-surface-container dark:bg-night-900">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading={loading}
        className="absolute inset-0 h-full w-full scale-110 object-cover blur-md"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-black/15" />
      <img
        src={src}
        alt={alt}
        loading={loading}
        className="relative z-[1] h-full w-full object-contain"
      />
    </div>
  );
}

/* ─── GalleryLightbox ─────────────────────────────────────── */

interface GalleryLightboxProps {
  images: string[];
  index: number;
  title: string;
  onClose: () => void;
}

export function GalleryLightbox({ images, index, title, onClose }: GalleryLightboxProps) {
  const [i, setI] = useState(index);
  useEffect(() => { setI(index); }, [index]);

  const goPrev = useCallback(() => {
    setI((x) => (x > 0 ? x - 1 : images.length - 1));
  }, [images.length]);
  const goNext = useCallback(() => {
    setI((x) => (x < images.length - 1 ? x + 1 : 0));
  }, [images.length]);

  // U-H5: focus trap, focus return and Escape come from the shared hook.
  const titleId = useId();
  const dialogRef = useModalA11y<HTMLDivElement>({ onClose });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
      if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, goPrev, goNext]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  if (images.length === 0) return null;
  const safe = Math.min(Math.max(i, 0), images.length - 1);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-5">
      <button
        type="button"
        aria-label="Close gallery"
        tabIndex={-1}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative z-10 flex flex-col w-full max-w-3xl max-h-[min(88vh,820px)] rounded-2xl overflow-hidden bg-zinc-950 border border-white/15 shadow-2xl pointer-events-auto outline-none"
      >
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 shrink-0 border-b border-white/10 bg-black/40">
          <h2 id={titleId} className="text-white/90 text-xs sm:text-sm font-headline font-semibold truncate min-w-0">
            <span className="sr-only">Photo gallery: </span>
            {title}
            <span className="text-white/45 font-normal ml-2 whitespace-nowrap">
              {safe + 1} / {images.length}
            </span>
          </h2>
          <div className="flex items-center gap-1 shrink-0">
            <span className="hidden sm:inline text-[10px] text-white/40 mr-1">← →</span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              aria-label="Close gallery"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center min-h-0 p-2 sm:p-4 relative bg-black/50">
          {images.length > 1 && (
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-1 sm:left-2 z-20 p-2 sm:p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" />
            </button>
          )}
          <img
            src={images[safe]}
            alt={`${title} — photo ${safe + 1}`}
            className="max-h-[min(62vh,520px)] sm:max-h-[min(68vh,560px)] w-full object-contain select-none"
          />
          {images.length > 1 && (
            <button
              type="button"
              onClick={goNext}
              className="absolute right-1 sm:right-2 z-20 p-2 sm:p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
              aria-label="Next image"
            >
              <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
