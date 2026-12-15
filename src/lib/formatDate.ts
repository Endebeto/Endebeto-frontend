/**
 * Calendar date for non-session timestamps (booked on, sent at, joined) in
 * the viewer's locale and zone, e.g. "14 Dec 2026". Session times use
 * lib/sessionTime instead, which always shows Addis Ababa time.
 */
export function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
