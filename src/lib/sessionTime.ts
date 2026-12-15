/**
 * Session times are local to Ethiopia, not to whoever is looking at them.
 *
 * A 09:00 session in Addis must read "09:00 EAT" for a guest browsing from
 * Berlin or New York, and a host who is travelling must still create it at
 * 09:00 Addis time. Every place that shows or builds a session time goes
 * through these helpers instead of the browser's zone.
 *
 * Africa/Addis_Ababa is UTC+3 all year (no daylight saving), which is what
 * makes the string conversions below exact.
 */

export const SESSION_TIME_ZONE = "Africa/Addis_Ababa";
export const SESSION_TIME_ZONE_LABEL = "EAT";
const SESSION_UTC_OFFSET = "+03:00";
const OFFSET_MS = 3 * 60 * 60 * 1000;

type DateInput = Date | string | number;

const toDate = (value: DateInput): Date | null => {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Wall-clock parts of `value` in Addis Ababa. */
function addisParts(d: Date) {
  const shifted = new Date(d.getTime() + OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** "09:00 EAT" */
export function formatSessionTime(value: DateInput, opts: { withZone?: boolean } = {}): string {
  const d = toDate(value);
  if (!d) return "";
  const time = d.toLocaleTimeString("en-GB", {
    timeZone: SESSION_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
  return opts.withZone === false ? time : `${time} ${SESSION_TIME_ZONE_LABEL}`;
}

/** "Sat, 14 Dec 2026" (date in Addis Ababa). Pass `options` to change the shape. */
export function formatSessionDate(
  value: DateInput,
  options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" },
): string {
  const d = toDate(value);
  if (!d) return "";
  return d.toLocaleDateString("en-GB", { ...options, timeZone: SESSION_TIME_ZONE });
}

/** "Sat, 14 Dec 2026 · 09:00 EAT" */
export function formatSessionDateTime(value: DateInput): string {
  const d = toDate(value);
  if (!d) return "";
  return `${formatSessionDate(d)} · ${formatSessionTime(d)}`;
}

/** "YYYY-MM-DD" of `value` in Addis Ababa (for grouping slots into date chips). */
export function sessionDateKey(value: DateInput): string {
  const d = toDate(value);
  if (!d) return "";
  const p = addisParts(d);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/**
 * `<input type="datetime-local">` value ("YYYY-MM-DDTHH:mm") showing `value`
 * in Addis wall time. Use with {@link sessionInputToISO} for round trips.
 */
export function toSessionDateTimeInput(value: DateInput): string {
  const d = toDate(value);
  if (!d) return "";
  const p = addisParts(d);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/**
 * Read a "YYYY-MM-DDTHH:mm" (or "YYYY-MM-DD" + "HH:mm") value as Addis wall
 * time and return the UTC ISO string to send to the API. Returns "" when the
 * input is not a complete date-time.
 */
export function sessionInputToISO(local: string, time?: string): string {
  const raw = time ? `${local}T${time}` : local;
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(raw.trim());
  if (!m) return "";
  const d = new Date(`${m[1]}T${m[2]}:${m[3] ?? "00"}${SESSION_UTC_OFFSET}`);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}
