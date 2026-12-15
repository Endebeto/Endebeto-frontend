/**
 * U-M6: rules shared by the host create and edit experience pages, so both
 * apply the same checks. Everything here is pure (no React) and unit-tested.
 */
import type { Experience } from "@/services/experiences.service";
import { sessionInputToISO } from "@/lib/sessionTime";
import { HOST_EXPERIENCE_CATEGORY_OPTIONS } from "@/lib/hostExperienceCategories";

export interface ExperienceFormFields {
  title: string;
  summary: string;
  description: string;
  category: string;
  price: string;
  duration: string;
  maxGuests: string;
  cancellationPolicy: string;
  /** datetime-local value in Addis wall time ("YYYY-MM-DDTHH:mm"). */
  nextOccurrenceAt: string;
  location: string;
  address: string;
}

export type DurationUnit = "hours" | "days";

export const EXPERIENCE_FORM_STEPS = ["Info", "Schedule", "Media", "Location"] as const;

export const DAYS_OF_WEEK = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
] as const;

export const TITLE_MIN = 10;
export const TITLE_MAX = 100;
export const DESCRIPTION_MIN = 20;
export const DURATION_MAX = 365;
export const MAX_GALLERY_PHOTOS = 5;
/** The backend needs the next occurrence at least this far ahead. */
export const MIN_LEAD_MS = 24 * 60 * 60 * 1000;

/* ─── duration ─────────────────────────────────────────── */

/** "3 hours", "1 day"; "" when the value is not a positive whole number. */
export function formatDuration(value: string, unit: DurationUnit): string {
  const parsed = parseInt(value.trim(), 10);
  if (!parsed || parsed <= 0) return "";
  return `${parsed} ${parsed === 1 ? unit.slice(0, -1) : unit}`;
}

/** Reads a stored duration ("3 hours", "Full day", …) back into the two inputs. */
export function parseDuration(dStr?: string): { val: string; unit: DurationUnit } {
  if (!dStr) return { val: "", unit: "hours" };
  const s = dStr.trim();
  if (/^full\s*day$/i.test(s)) return { val: "1", unit: "days" };
  if (/^half\s*day$/i.test(s)) return { val: "4", unit: "hours" };
  const m = s.match(/^(\d+)\s*(hours?|hrs?|days?)$/i);
  if (!m) return { val: "", unit: "hours" };
  return { val: m[1], unit: m[2].toLowerCase().startsWith("d") ? "days" : "hours" };
}

/* ─── duplicate title ──────────────────────────────────── */

/**
 * True when the host already has a non-rejected listing with this title.
 * Pass `excludeId` on the edit page so a listing never clashes with itself.
 */
export function isDuplicateTitle(
  title: string,
  experiences: ReadonlyArray<Pick<Experience, "title" | "status"> & { _id?: string; id?: string }>,
  excludeId?: string,
): boolean {
  const needle = title.trim().toLowerCase();
  if (!needle) return false;
  return experiences.some((e) => {
    const id = e._id ?? e.id;
    if (excludeId && id === excludeId) return false;
    return (e.title ?? "").trim().toLowerCase() === needle && e.status !== "rejected";
  });
}

/* ─── validation ───────────────────────────────────────── */

export type ExperienceFieldKey =
  | "title"
  | "category"
  | "maxGuests"
  | "description"
  | "price"
  | "duration"
  | "schedule"
  | "coverFile"
  | "location";

/** DOM id of the wrapper for each field, used to scroll to the first error. */
export const EXPERIENCE_FIELD_IDS: Record<ExperienceFieldKey, string> = {
  title: "field-title",
  category: "field-category",
  maxGuests: "field-maxGuests",
  description: "field-description",
  price: "field-price",
  duration: "field-duration",
  schedule: "field-schedule",
  coverFile: "field-cover",
  location: "field-location",
};

export interface ScheduleIssue {
  error: string;
  /** Short label for the "Please complete required fields" toast. */
  missing: string;
}

export interface ValidateExperienceInput {
  title: string;
  category: string;
  maxGuests: string;
  description: string;
  price: string;
  durationValue: string;
  hasCover: boolean;
  location: string;
  duplicateTitle?: boolean;
  /** Page-specific schedule problem, if any (see {@link validateCreateSchedule}). */
  schedule?: ScheduleIssue | null;
}

export interface ExperienceValidation {
  isValid: boolean;
  errors: Partial<Record<ExperienceFieldKey, string>>;
  missingLabels: string[];
  firstErrorId?: string;
}

/**
 * Validates the fields both pages share. `skip` leaves out fields the host
 * cannot change (booking-locked fields on the edit page).
 */
export function validateExperience(
  input: ValidateExperienceInput,
  opts: { skip?: ReadonlyArray<ExperienceFieldKey> } = {},
): ExperienceValidation {
  const skip = new Set(opts.skip ?? []);
  const errors: Partial<Record<ExperienceFieldKey, string>> = {};
  const missingLabels: string[] = [];
  let firstErrorId: string | undefined;

  const fail = (key: ExperienceFieldKey, error: string, missing: string) => {
    if (skip.has(key) || errors[key]) return;
    errors[key] = error;
    missingLabels.push(missing);
    if (!firstErrorId) firstErrorId = EXPERIENCE_FIELD_IDS[key];
  };

  // 1. Title
  const title = input.title.trim();
  if (!title) fail("title", "Experience title is required", "Title");
  else if (title.length < TITLE_MIN)
    fail(
      "title",
      `Title must be at least ${TITLE_MIN} characters (currently ${title.length})`,
      `Title (at least ${TITLE_MIN} chars)`,
    );
  else if (title.length > TITLE_MAX)
    fail("title", `Title must be ${TITLE_MAX} characters or less`, `Title (max ${TITLE_MAX} chars)`);
  else if (input.duplicateTitle)
    fail("title", "You already have an active experience with this title", "Unique title");

  // 2. Category
  if (!input.category) fail("category", "Please select an experience category", "Category");

  // 3. Max guests
  const maxGuests = Number(input.maxGuests);
  if (!input.maxGuests || Number.isNaN(maxGuests) || maxGuests < 1)
    fail("maxGuests", "Max guests must be at least 1", "Max Guests");

  // 4. Description
  const description = input.description.trim();
  if (!description) fail("description", "Full description is required", "Description");
  else if (description.length < DESCRIPTION_MIN)
    fail(
      "description",
      `Description must be at least ${DESCRIPTION_MIN} characters (currently ${description.length})`,
      `Description (min ${DESCRIPTION_MIN} chars)`,
    );

  // 5. Price
  const price = Number(input.price);
  if (!input.price || Number.isNaN(price) || price <= 0)
    fail("price", "Price must be greater than 0 ETB", "Price");

  // 6. Duration
  const duration = parseInt(input.durationValue.trim(), 10);
  if (!input.durationValue || Number.isNaN(duration) || duration <= 0)
    fail("duration", "Please enter a valid duration (e.g. 3 hours)", "Duration");
  else if (duration > DURATION_MAX)
    fail("duration", `Duration cannot exceed ${DURATION_MAX}`, `Duration (max ${DURATION_MAX})`);

  // 7. Schedule
  if (input.schedule) fail("schedule", input.schedule.error, input.schedule.missing);

  // 8. Cover photo
  if (!input.hasCover) fail("coverFile", "Please upload a cover photo for your listing", "Cover photo");

  // 9. Location
  if (!input.location.trim())
    fail("location", "Please enter a location or drop a pin on the map", "Location");

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    missingLabels,
    firstErrorId,
  };
}

/* ─── schedule (Addis Ababa wall time) ─────────────────── */

export interface RecurringRuleInput {
  daysOfWeek: ReadonlyArray<number>;
  /** "HH:mm", Addis wall time. */
  timeOfDay: string;
  /** "YYYY-MM-DD" calendar dates, inclusive. */
  startDate: string;
  endDate: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseYmd(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/**
 * Sessions a recurring rule produces that start at least 24h from `now`,
 * placed at `timeOfDay` Addis time (the same way the backend builds them).
 */
export function computeRecurringSessions(
  rule: RecurringRuleInput,
  now: number = Date.now(),
): { firstIso: string; count: number } {
  const start = parseYmd(rule.startDate);
  const end = parseYmd(rule.endDate);
  if (
    start == null ||
    end == null ||
    rule.daysOfWeek.length === 0 ||
    !/^\d{2}:\d{2}$/.test(rule.timeOfDay)
  ) {
    return { firstIso: "", count: 0 };
  }
  const minFuture = now + MIN_LEAD_MS;
  let firstIso = "";
  let count = 0;
  for (let day = start; day <= end; day += DAY_MS) {
    const d = new Date(day);
    if (!rule.daysOfWeek.includes(d.getUTCDay())) continue;
    const ymd = d.toISOString().slice(0, 10);
    const iso = sessionInputToISO(ymd, rule.timeOfDay);
    if (iso && new Date(iso).getTime() >= minFuture) {
      if (!firstIso) firstIso = iso;
      count++;
    }
  }
  return { firstIso, count };
}

/** Create page: what is wrong with the chosen schedule, or null. */
export function validateCreateSchedule(
  input:
    | ({ mode: "recurring" } & RecurringRuleInput)
    | { mode: "single"; nextOccurrenceAt: string },
  now: number = Date.now(),
): ScheduleIssue | null {
  if (input.mode === "single") {
    if (!input.nextOccurrenceAt)
      return { error: "Please select a date and start time", missing: "Schedule date & time" };
    const iso = sessionInputToISO(input.nextOccurrenceAt);
    if (!iso || new Date(iso).getTime() < now + MIN_LEAD_MS)
      return {
        error: "Next occurrence must be at least 24 hours in the future",
        missing: "Occurrence date (min 24h ahead)",
      };
    return null;
  }
  if (input.daysOfWeek.length === 0)
    return { error: "Please select at least one day of the week", missing: "Recurring weekdays" };
  if (!input.timeOfDay)
    return { error: "Please specify a session start time", missing: "Session time" };
  if (!input.startDate || !input.endDate)
    return { error: "Please specify both start date and end date", missing: "Schedule dates" };
  if (input.endDate < input.startDate)
    return { error: "End date must be after start date", missing: "Valid schedule date range" };
  const { firstIso, count } = computeRecurringSessions(input, now);
  if (!firstIso || count === 0)
    return {
      error:
        "No upcoming sessions found matching these days. The first session must be at least 24 hours in the future.",
      missing: "Upcoming sessions (min 24h ahead)",
    };
  return null;
}

/**
 * U-H1: what the edit page sends for `nextOccurrenceAt`.
 *
 * - Slot-based listings derive the date from their sessions: never send it.
 * - Unchanged values are not re-sent (the backend re-checks the 24h rule on
 *   every value it receives, which used to break unrelated edits).
 * - A changed value is read as Addis wall time and sent as a UTC ISO string.
 * - An empty value is allowed for stopped listings (no date to begin with).
 *
 * Returns `{ iso }` to send, `{}` to leave it out, or `{ error }`.
 */
export function resolveNextOccurrenceUpdate(
  initialInput: string,
  currentInput: string,
  opts: { slotBased: boolean; now?: number },
): { iso?: string; error?: string } {
  if (opts.slotBased) return {};
  if (currentInput === initialInput) return {};
  if (!currentInput) {
    return initialInput ? { error: "Please pick the next date and time" } : {};
  }
  const iso = sessionInputToISO(currentInput);
  if (!iso) return { error: "Please pick a valid date and time" };
  const now = opts.now ?? Date.now();
  if (new Date(iso).getTime() < now + MIN_LEAD_MS) {
    return { error: "Next occurrence must be at least 24 hours in the future" };
  }
  return { iso };
}

/* ─── images ───────────────────────────────────────────── */

/** Matches the backend upload middleware (multer 5 MB, Cloudinary jpg/png/webp). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_IMAGE_ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");

/** Error message for a picked file the backend would reject, or null. */
export function validateImageFile(file: Pick<File, "type" | "size" | "name">): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as ReadonlyArray<string>).includes(file.type)) {
    return `${file.name || "This file"} is not a supported image. Use JPG, PNG or WEBP.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${file.name || "This image"} is larger than 5 MB. Please pick a smaller photo.`;
  }
  return null;
}

/** Categories a host may publish in (all standard ones for hosts approved before the field existed). */
export function hostCategoryOptions(approvedCategories: ReadonlyArray<string> | undefined): string[] {
  return approvedCategories && approvedCategories.length > 0
    ? [...approvedCategories]
    : [...HOST_EXPERIENCE_CATEGORY_OPTIONS];
}
