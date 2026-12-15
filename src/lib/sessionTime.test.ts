import { describe, expect, it } from "vitest";
import {
  formatSessionTime,
  sessionDateKey,
  sessionInputToISO,
  toSessionDateTimeInput,
} from "./sessionTime";

describe("sessionTime", () => {
  // 06:00 UTC = 09:00 in Addis Ababa.
  const iso = "2026-12-14T06:00:00.000Z";

  it("formats in Addis time with a zone label, whatever the browser zone", () => {
    expect(formatSessionTime(iso)).toBe("09:00 EAT");
    expect(formatSessionTime(iso, { withZone: false })).toBe("09:00");
  });

  it("groups by the Addis calendar date", () => {
    // 22:30 UTC on the 13th is 01:30 on the 14th in Addis.
    expect(sessionDateKey("2026-12-13T22:30:00.000Z")).toBe("2026-12-14");
  });

  it("round-trips datetime-local values as Addis wall time", () => {
    expect(toSessionDateTimeInput(iso)).toBe("2026-12-14T09:00");
    expect(sessionInputToISO("2026-12-14T09:00")).toBe(iso);
    expect(sessionInputToISO("2026-12-14", "09:00")).toBe(iso);
  });

  it("rejects incomplete input", () => {
    expect(sessionInputToISO("2026-12-14")).toBe("");
    expect(formatSessionTime("not a date")).toBe("");
  });
});
