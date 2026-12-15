import { describe, expect, it } from "vitest";
import {
  computeRecurringSessions,
  formatDuration,
  isDuplicateTitle,
  parseDuration,
  resolveNextOccurrenceUpdate,
  validateCreateSchedule,
  validateExperience,
  validateImageFile,
  type ValidateExperienceInput,
} from "./experienceForm";

const valid: ValidateExperienceInput = {
  title: "Coffee ceremony in Piazza",
  category: "Coffee Ceremony",
  maxGuests: "8",
  description: "A slow afternoon roasting and brewing coffee together.",
  price: "1200",
  durationValue: "3",
  hasCover: true,
  location: "Piazza, Addis Ababa",
};

describe("validateExperience", () => {
  it("accepts a complete listing", () => {
    const r = validateExperience(valid);
    expect(r.isValid).toBe(true);
    expect(r.errors).toEqual({});
    expect(r.firstErrorId).toBeUndefined();
  });

  it("checks title length, price > 0, guests >= 1 and description length", () => {
    const r = validateExperience({
      ...valid,
      title: "Short",
      price: "0",
      maxGuests: "0",
      description: "too short",
    });
    expect(r.isValid).toBe(false);
    expect(r.errors.title).toMatch(/at least 10 characters/);
    expect(r.errors.price).toMatch(/greater than 0/);
    expect(r.errors.maxGuests).toMatch(/at least 1/);
    expect(r.errors.description).toMatch(/at least 20 characters/);
    // The first error in form order is the title.
    expect(r.firstErrorId).toBe("field-title");
  });

  it("rejects titles over 100 characters and duplicate titles", () => {
    expect(validateExperience({ ...valid, title: "x".repeat(101) }).errors.title).toMatch(
      /100 characters or less/,
    );
    expect(validateExperience({ ...valid, duplicateTitle: true }).errors.title).toMatch(
      /already have an active experience/,
    );
  });

  it("checks duration, cover photo, location and the schedule issue", () => {
    const r = validateExperience({
      ...valid,
      durationValue: "400",
      hasCover: false,
      location: "  ",
      schedule: { error: "Pick a date", missing: "Schedule" },
    });
    expect(r.errors.duration).toMatch(/cannot exceed 365/);
    expect(r.errors.coverFile).toBeDefined();
    expect(r.errors.location).toBeDefined();
    expect(r.errors.schedule).toBe("Pick a date");
    expect(r.missingLabels).toEqual([
      "Duration (max 365)",
      "Schedule",
      "Cover photo",
      "Location",
    ]);
    expect(r.firstErrorId).toBe("field-duration");
  });

  it("skips fields the booking lock freezes", () => {
    const r = validateExperience(
      { ...valid, title: "", price: "0" },
      { skip: ["title", "price"] },
    );
    expect(r.isValid).toBe(true);
  });
});

describe("isDuplicateTitle", () => {
  const mine = [
    { _id: "a", title: "Coffee Ceremony in Piazza", status: "approved" as const },
    { _id: "b", title: "Old rejected tour", status: "rejected" as const },
  ];
  it("matches case- and space-insensitively, ignoring rejected listings", () => {
    expect(isDuplicateTitle("  coffee ceremony in piazza ", mine)).toBe(true);
    expect(isDuplicateTitle("Old rejected tour", mine)).toBe(false);
  });
  it("never matches the listing being edited", () => {
    expect(isDuplicateTitle("Coffee Ceremony in Piazza", mine, "a")).toBe(false);
  });
});

describe("duration helpers", () => {
  it("round-trips the two inputs", () => {
    expect(formatDuration("3", "hours")).toBe("3 hours");
    expect(formatDuration("1", "days")).toBe("1 day");
    expect(formatDuration("0", "hours")).toBe("");
    expect(parseDuration("3 hours")).toEqual({ val: "3", unit: "hours" });
    expect(parseDuration("Full day")).toEqual({ val: "1", unit: "days" });
    expect(parseDuration("whenever")).toEqual({ val: "", unit: "hours" });
  });
});

describe("resolveNextOccurrenceUpdate (U-H1)", () => {
  // 2026-12-15 06:00 UTC = 09:00 in Addis.
  const now = Date.parse("2026-12-15T06:00:00.000Z");

  it("sends nothing when the value is unchanged, even if it is now < 24h away", () => {
    expect(
      resolveNextOccurrenceUpdate("2026-12-15T10:00", "2026-12-15T10:00", { slotBased: false, now }),
    ).toEqual({});
  });

  it("never sends a date for slot-based listings", () => {
    expect(
      resolveNextOccurrenceUpdate("2026-12-20T10:00", "2026-12-25T10:00", { slotBased: true, now }),
    ).toEqual({});
  });

  it("allows a stopped listing (no date) to stay empty", () => {
    expect(resolveNextOccurrenceUpdate("", "", { slotBased: false, now })).toEqual({});
  });

  it("sends a changed value as a UTC instant read in Addis time", () => {
    expect(
      resolveNextOccurrenceUpdate("2026-12-20T10:00", "2026-12-21T09:00", { slotBased: false, now }),
    ).toEqual({ iso: "2026-12-21T06:00:00.000Z" });
  });

  it("rejects a changed value under 24h ahead, and clearing a set date", () => {
    expect(
      resolveNextOccurrenceUpdate("2026-12-20T10:00", "2026-12-16T08:00", { slotBased: false, now })
        .error,
    ).toMatch(/24 hours/);
    expect(
      resolveNextOccurrenceUpdate("2026-12-20T10:00", "", { slotBased: false, now }).error,
    ).toBeDefined();
  });
});

describe("computeRecurringSessions / validateCreateSchedule", () => {
  // Mon 2026-12-14 06:00 UTC (09:00 Addis).
  const now = Date.parse("2026-12-14T06:00:00.000Z");
  const rule = {
    daysOfWeek: [0, 6], // Sun, Sat
    timeOfDay: "10:00",
    startDate: "2026-12-14",
    endDate: "2026-12-27",
  };

  it("places sessions at Addis wall time, whatever the browser zone", () => {
    const r = computeRecurringSessions(rule, now);
    // Sat 19, Sun 20, Sat 26, Sun 27 → 4 sessions; first is Sat 19 10:00 EAT.
    expect(r.count).toBe(4);
    expect(r.firstIso).toBe("2026-12-19T07:00:00.000Z");
  });

  it("skips sessions less than 24h away", () => {
    const r = computeRecurringSessions({ ...rule, daysOfWeek: [1, 2] }, now);
    // Mon 14 is today (too soon); Tue 15 10:00 EAT is 25h away; Mon 21, Tue 22.
    expect(r.count).toBe(3);
    expect(r.firstIso).toBe("2026-12-15T07:00:00.000Z");
  });

  it("explains what is wrong with a schedule", () => {
    expect(validateCreateSchedule({ mode: "recurring", ...rule, daysOfWeek: [] }, now)?.error).toMatch(
      /at least one day/,
    );
    expect(
      validateCreateSchedule({ mode: "recurring", ...rule, endDate: "2026-12-01" }, now)?.error,
    ).toMatch(/after start date/);
    expect(validateCreateSchedule({ mode: "recurring", ...rule }, now)).toBeNull();
    expect(validateCreateSchedule({ mode: "single", nextOccurrenceAt: "" }, now)?.error).toBeDefined();
    expect(
      validateCreateSchedule({ mode: "single", nextOccurrenceAt: "2026-12-14T20:00" }, now)?.error,
    ).toMatch(/24 hours/);
    expect(
      validateCreateSchedule({ mode: "single", nextOccurrenceAt: "2026-12-16T09:00" }, now),
    ).toBeNull();
  });
});

describe("validateImageFile (U-M5)", () => {
  it("accepts JPG/PNG/WEBP up to 5 MB", () => {
    expect(validateImageFile({ name: "a.jpg", type: "image/jpeg", size: 1024 })).toBeNull();
    expect(validateImageFile({ name: "a.webp", type: "image/webp", size: 5 * 1024 * 1024 })).toBeNull();
  });
  it("rejects other types and larger files", () => {
    expect(validateImageFile({ name: "a.pdf", type: "application/pdf", size: 10 })).toMatch(
      /not a supported image/,
    );
    expect(
      validateImageFile({ name: "big.png", type: "image/png", size: 5 * 1024 * 1024 + 1 }),
    ).toMatch(/larger than 5 MB/);
  });
});
