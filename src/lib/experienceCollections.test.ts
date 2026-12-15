import { describe, expect, it } from "vitest";
import {
  EXPERIENCE_COLLECTIONS,
  experienceTheme,
  matchesExperienceCollection,
} from "@/lib/experienceCollections";
import type { Experience } from "@/services/experiences.service";

function exp(partial: Partial<Experience>): Experience {
  return {
    _id: Math.random().toString(36).slice(2),
    title: "",
    summary: "",
    category: "",
    duration: "1 day",
    price: 1000,
    ratingsAverage: 0,
    ratingsQuantity: 0,
    ...partial,
  } as Experience;
}

describe("experienceTheme", () => {
  it.each([
    ["Food", "food-coffee"],
    ["Coffee Ceremony", "food-coffee"],
    ["Food & Cooking", "food-coffee"],
    ["Culture", "culture-heritage"],
    ["History & Heritage", "culture-heritage"],
    ["Arts & Crafts", "culture-heritage"],
    ["Nature", "nature-adventure"],
    ["Adventure", "nature-adventure"],
    ["Nature & Wildlife", "nature-adventure"],
  ])("maps category %s to %s", (category, theme) => {
    expect(experienceTheme(exp({ category }))).toBe(theme);
  });

  it("falls back to the title when the category is unknown", () => {
    expect(experienceTheme(exp({ category: "Misc", title: "Yirgacheffe Coffee Farms and Tasting Journey" }))).toBe("food-coffee");
    expect(experienceTheme(exp({ category: "Misc", title: "Lake Langano Kayaking and Birdwatching" }))).toBe("nature-adventure");
  });

  it("puts each experience in at most one theme shelf", () => {
    const e = exp({ category: "Coffee Ceremony" });
    const themes = ["culture-heritage", "food-coffee", "nature-adventure"].filter((s) => matchesExperienceCollection(e, s));
    expect(themes).toEqual(["food-coffee"]);
  });
});

describe("time-based collections", () => {
  it("does not treat every one-day trip as a weekend plan", () => {
    const wednesday = new Date();
    wednesday.setDate(wednesday.getDate() + ((3 - wednesday.getDay() + 7) % 7 || 7));
    expect(matchesExperienceCollection(exp({ duration: "1 day", nextOccurrenceAt: wednesday.toISOString() }), "weekend-plans")).toBe(false);

    const saturday = new Date();
    saturday.setDate(saturday.getDate() + ((6 - saturday.getDay() + 7) % 7 || 7));
    expect(matchesExperienceCollection(exp({ duration: "1 day", nextOccurrenceAt: saturday.toISOString() }), "weekend-plans")).toBe(true);
  });

  it("splits half-day and multi-day trips", () => {
    expect(matchesExperienceCollection(exp({ duration: "4 hours" }), "half-day")).toBe(true);
    expect(matchesExperienceCollection(exp({ duration: "1 day" }), "half-day")).toBe(false);
    expect(matchesExperienceCollection(exp({ duration: "3 Days" }), "multi-day")).toBe(true);
  });

  it("keeps collection slugs unique", () => {
    const slugs = EXPERIENCE_COLLECTIONS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
