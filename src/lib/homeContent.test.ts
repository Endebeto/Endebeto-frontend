import { describe, expect, it } from "vitest";
import { FESTIVALS, shortGuestName, upcomingFestivals } from "@/lib/homeContent";

describe("shortGuestName", () => {
  it("keeps the first name and the last initial", () => {
    expect(shortGuestName("Sara Mekonnen")).toBe("Sara M.");
    expect(shortGuestName("  Abebe  Kebede Tesfaye ")).toBe("Abebe T.");
  });

  it("handles single and missing names", () => {
    expect(shortGuestName("Liya")).toBe("Liya");
    expect(shortGuestName("")).toBe("Endebeto guest");
    expect(shortGuestName(undefined)).toBe("Endebeto guest");
  });
});

describe("upcomingFestivals", () => {
  it("lists festivals in date order with valid ISO dates", () => {
    const dates = FESTIVALS.map((f) => f.date);
    expect([...dates].sort()).toEqual(dates);
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("returns the next three from today, including today", () => {
    expect(upcomingFestivals("2026-12-10").map((f) => f.name)).toEqual([
      "Genna",
      "Timkat",
      "Fasika",
    ]);
    expect(upcomingFestivals("2027-01-19")[0]).toMatchObject({ name: "Timkat", date: "2027-01-19" });
  });

  it("returns nothing once the list runs out", () => {
    expect(upcomingFestivals("2030-01-01")).toEqual([]);
  });
});
