/** Shared input classes for the host create / edit experience forms. */
export const EXPERIENCE_INPUT_CLS =
  "w-full bg-white dark:bg-night-800 border border-outline-variant/40 dark:border-night-600 rounded-xl px-4 py-3 text-on-surface dark:text-night-100 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 dark:focus:border-mint-400/50 transition-all placeholder:text-on-surface-variant/50 dark:placeholder:text-night-500";

export const EXPERIENCE_INPUT_ERROR_CLS =
  "border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-50/20 dark:bg-red-950/20";

/** Mount above host layout + Leaflet (see index.html `#modal-root`, z-index in index.css). */
export function getHostModalContainer(): HTMLElement {
  return document.getElementById("modal-root") ?? document.body;
}
