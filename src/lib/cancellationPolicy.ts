/**
 * Refund design (docs/REFUND_DESIGN.md): host-chosen free-cancellation
 * windows. Mirrors backend/utils/cancellationPolicy.js.
 */
import { formatSessionDate, formatSessionTime } from "./sessionTime";

export type CancellationPolicy = "24h" | "48h" | "7d" | "none";

export const DEFAULT_CANCELLATION_POLICY: CancellationPolicy = "24h";

export const CANCELLATION_POLICY_OPTIONS: Array<{
  value: CancellationPolicy;
  label: string;
  hint: string;
}> = [
  { value: "24h", label: "24 hours", hint: "Free cancellation up to 24 hours before the session" },
  { value: "48h", label: "48 hours", hint: "Free cancellation up to 48 hours before the session" },
  { value: "7d", label: "7 days", hint: "Free cancellation up to 7 days before the session" },
  { value: "none", label: "No free cancellation", hint: "Guests are not refunded if they cancel" },
];

const POLICY_HOURS: Record<CancellationPolicy, number | null> = {
  "24h": 24,
  "48h": 48,
  "7d": 7 * 24,
  none: null,
};

export function normalisePolicy(p: unknown): CancellationPolicy {
  return p === "24h" || p === "48h" || p === "7d" || p === "none"
    ? p
    : DEFAULT_CANCELLATION_POLICY;
}

/** Short line for listing pages, e.g. "Free cancellation up to 48 hours before". */
/** Cutoff for a session start, or null when there is no free cancellation. */
export function freeCancelUntil(p: unknown, sessionStart: string | Date | null | undefined): Date | null {
  const hours = POLICY_HOURS[normalisePolicy(p)];
  if (hours == null || !sessionStart) return null;
  const start = new Date(sessionStart).getTime();
  if (!Number.isFinite(start)) return null;
  return new Date(start - hours * 60 * 60 * 1000);
}

/**
 * Line for checkout / booking cards, in Addis Ababa time:
 *   "Free cancellation until Sat 14 Dec, 10:00 EAT" (cutoff in the future)
 *   "No free cancellation for this session"         (none, or cutoff passed)
 */
export function cutoffLabel(cutoff: Date | string | null | undefined, now = new Date()): string {
  if (!cutoff) return "No free cancellation for this session";
  const d = new Date(cutoff);
  if (!Number.isFinite(d.getTime()) || d.getTime() <= now.getTime()) {
    return "No free cancellation for this session";
  }
  const day = formatSessionDate(d, { weekday: "short", day: "numeric", month: "short" });
  return `Free cancellation until ${day}, ${formatSessionTime(d)}`;
}

/** Re-exported so existing imports keep working; the one implementation lives in lib/money. */
export { etb } from "./money";
