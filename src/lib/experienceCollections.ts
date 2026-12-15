import type { Experience } from "@/services/experiences.service";

export const EXPERIENCE_COLLECTIONS = [
  {
    slug: "hot-deals",
    title: "Hot deals",
    description: "Save on a local experience you’ll remember.",
  },
  {
    slug: "weekend-plans",
    title: "This weekend",
    description: "Short experiences with a Saturday or Sunday departure.",
  },
  {
    slug: "culture-heritage",
    title: "Culture & heritage",
    description: "Meet Ethiopia through its stories, places, and traditions.",
  },
  {
    slug: "food-coffee",
    title: "Food & coffee",
    description: "Taste local favorites and learn the rituals behind them.",
  },
  {
    slug: "nature-adventure",
    title: "Nature & adventure",
    description: "Get outside for wild landscapes and active days.",
  },
  {
    slug: "half-day",
    title: "Half-day escapes",
    description: "Make the most of a few free hours.",
  },
  {
    slug: "multi-day",
    title: "Multi-day journeys",
    description: "Go deeper with trips that span several days.",
  },
] as const;

export type ExperienceCollectionSlug = (typeof EXPERIENCE_COLLECTIONS)[number]["slug"];

/** Theme collections are mutually exclusive: every experience gets at most one. */
type ThemeSlug = Extract<ExperienceCollectionSlug, "culture-heritage" | "food-coffee" | "nature-adventure">;

export function isExperienceCollectionSlug(
  value: string | null | undefined,
): value is ExperienceCollectionSlug {
  return EXPERIENCE_COLLECTIONS.some((collection) => collection.slug === value);
}

export function getExperienceCollection(slug: string | null | undefined) {
  return EXPERIENCE_COLLECTIONS.find((collection) => collection.slug === slug);
}

export function durationHours(exp: Experience): number | null {
  if (typeof exp.durationValue === "number" && Number.isFinite(exp.durationValue)) {
    const isDays =
      exp.durationUnit === "days" ||
      (!exp.durationUnit && /day/i.test(exp.duration ?? ""));
    return isDays ? exp.durationValue * 24 : exp.durationValue;
  }

  const match = (exp.duration ?? "").match(/(\d+(?:\.\d+)?)\s*(hours?|days?)/i);
  if (!match) return null;
  const value = Number(match[1]);
  return /day/i.test(match[2]) ? value * 24 : value;
}

/**
 * Category → theme. Hosts pick from a fixed list today ("Food & Cooking",
 * "Coffee Ceremony", …) but older listings use short labels ("Food", "Culture"),
 * so match on whole words rather than exact strings.
 */
const CATEGORY_THEME_RULES: { theme: ThemeSlug; pattern: RegExp }[] = [
  { theme: "food-coffee", pattern: /\b(food|cook\w*|cuisine|culinary|coffee|dining|tasting)\b/i },
  {
    theme: "nature-adventure",
    pattern: /\b(nature|wildlife|adventure|trek\w*|hik\w*|mountains?|outdoors?|wellness|safari)\b/i,
  },
  {
    theme: "culture-heritage",
    pattern: /\b(cultur\w*|heritage|histor\w*|arts?|crafts?|spiritual\w*|religio\w*|music|dance|language|photography)\b/i,
  },
];

/** Used only when the category itself is missing or not recognised. */
const TEXT_THEME_KEYWORDS: Record<ThemeSlug, RegExp> = {
  "food-coffee": /\b(food|coffee|injera|cook\w*|cuisine|culinary|tasting|market|roast\w*|tej|spices?|kitchen|feast|flavou?rs?)\b/gi,
  "nature-adventure":
    /\b(hike|hiking|trek\w*|mountains?|safari|wildlife|birds?\w*|lakes?|falls|caves?|kayak\w*|cycl\w*|volcano|park|forest|plateau|springs?|river)\b/gi,
  "culture-heritage":
    /\b(church\w*|monaster\w*|castles?|heritage|histor\w*|ancient|stelae|villages?|weaving|crafts?|museum|old town|tradition\w*|ceremon\w*|music|dance)\b/gi,
};

const themeCache = new WeakMap<Experience, ThemeSlug | null>();

/** The single editorial theme an experience belongs to, or null if none fits. */
export function experienceTheme(exp: Experience): ThemeSlug | null {
  const cached = themeCache.get(exp);
  if (cached !== undefined) return cached;

  const category = (exp.category ?? "").trim();
  let theme: ThemeSlug | null =
    CATEGORY_THEME_RULES.find((rule) => rule.pattern.test(category))?.theme ?? null;

  if (!theme) {
    const text = `${exp.title ?? ""} ${exp.summary ?? ""}`;
    let best = 0;
    for (const [slug, pattern] of Object.entries(TEXT_THEME_KEYWORDS) as [ThemeSlug, RegExp][]) {
      const hits = text.match(pattern)?.length ?? 0;
      if (hits > best) {
        best = hits;
        theme = slug;
      }
    }
  }

  themeCache.set(exp, theme);
  return theme;
}

function hasDeal(exp: Experience): boolean {
  return (
    typeof exp.priceDiscount === "number" &&
    exp.priceDiscount >= 0 &&
    exp.priceDiscount < exp.price
  );
}

/** Next departure falls on a Saturday or Sunday within the coming two weekends. */
function departsThisWeekend(exp: Experience, now = new Date()): boolean {
  if (!exp.nextOccurrenceAt) return false;
  const next = new Date(exp.nextOccurrenceAt);
  if (Number.isNaN(next.getTime()) || next.getTime() < now.getTime()) return false;
  const day = next.getDay();
  const isWeekend = day === 0 || day === 6;
  const withinTwoWeeks = next.getTime() - now.getTime() <= 14 * 24 * 60 * 60 * 1000;
  return isWeekend && withinTwoWeeks;
}

export function matchesExperienceCollection(
  exp: Experience,
  slug: string | null | undefined,
): boolean {
  switch (slug) {
    case "hot-deals":
      return hasDeal(exp);
    case "weekend-plans": {
      const hours = durationHours(exp);
      return departsThisWeekend(exp) && (hours === null || hours <= 48);
    }
    case "half-day": {
      const hours = durationHours(exp);
      return hours !== null && hours <= 6;
    }
    case "multi-day": {
      const hours = durationHours(exp);
      return hours !== null && hours >= 48;
    }
    case "culture-heritage":
    case "food-coffee":
    case "nature-adventure":
      return experienceTheme(exp) === slug;
    default:
      return true;
  }
}

function rating(exp: Experience): number {
  return exp.ratingsQuantity > 0 && typeof exp.ratingsAverage === "number" ? exp.ratingsAverage : 0;
}

function soonest(a: Experience, b: Experience): number {
  return (a.nextOccurrenceAt ?? "￿").localeCompare(b.nextOccurrenceAt ?? "￿");
}

export function sortExperienceCollection(
  experiences: Experience[],
  slug: ExperienceCollectionSlug,
): Experience[] {
  const matching = experiences.filter((exp) => matchesExperienceCollection(exp, slug));
  // Sold-out listings always sink to the end of a shelf.
  const soldOutLast = (a: Experience, b: Experience) =>
    Number(a.isSoldOut === true) - Number(b.isSoldOut === true);

  if (slug === "hot-deals") {
    const savings = (e: Experience) => (e.price - (e.priceDiscount ?? e.price)) / (e.price || 1);
    return matching.sort((a, b) => soldOutLast(a, b) || savings(b) - savings(a));
  }
  if (slug === "weekend-plans") {
    return matching.sort((a, b) => soldOutLast(a, b) || soonest(a, b));
  }
  return matching.sort(
    (a, b) =>
      soldOutLast(a, b) ||
      rating(b) - rating(a) ||
      b.ratingsQuantity - a.ratingsQuantity ||
      soonest(a, b),
  );
}
