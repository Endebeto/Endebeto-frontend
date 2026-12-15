/** Static homepage content and pure helpers (kept out of component files for fast refresh). */

export type Festival = {
  name: string;
  /** Gregorian date of the main day, YYYY-MM-DD. */
  date: string;
  where: string;
  blurb: string;
};

/**
 * Gregorian dates for the Ethiopian festival calendar. Genna is fixed on
 * 7 January; Timkat, Enkutatash and Meskel move a day in the Ethiopian year
 * that follows a 6-day Pagume (New Year on 12 Sep 2027 → Meskel 28 Sep 2027,
 * Timkat 20 Jan 2028). Fasika follows Orthodox Easter. Irreecha is announced
 * each year by the Gadaa council, so it is not listed with a fixed date.
 * Sources: timeanddate.com/holidays/ethiopia, checked Dec 2026.
 * Extend this list before Sep 2028 or the section shows fewer cards and then hides.
 */
export const FESTIVALS: Festival[] = [
  {
    name: "Genna",
    date: "2027-01-07",
    where: "Churches nationwide",
    blurb: "Ethiopian Christmas: night-long services, white netela shawls and a family feast at dawn.",
  },
  {
    name: "Timkat",
    date: "2027-01-19",
    where: "Jan Meda, Addis Ababa",
    blurb: "Epiphany. Processions carry the tabots to water for blessings, songs and three days of celebration.",
  },
  {
    name: "Fasika",
    date: "2027-05-02",
    where: "Homes and churches",
    blurb: "Easter ends the 55-day fast with a midnight service and a big shared meal.",
  },
  {
    name: "Enkutatash",
    date: "2027-09-12",
    where: "Nationwide",
    blurb: "New Year as the rains end, with yellow Meskel daisies and children singing door to door.",
  },
  {
    name: "Meskel",
    date: "2027-09-28",
    where: "Meskel Square, Addis Ababa",
    blurb: "The Demera bonfire is lit on the eve to mark the finding of the True Cross. UNESCO-listed.",
  },
  {
    name: "Genna",
    date: "2028-01-07",
    where: "Churches nationwide",
    blurb: "Ethiopian Christmas: night-long services, white netela shawls and a family feast at dawn.",
  },
  {
    name: "Timkat",
    date: "2028-01-20",
    where: "Jan Meda, Addis Ababa",
    blurb: "Epiphany. Processions carry the tabots to water for blessings, songs and three days of celebration.",
  },
  {
    name: "Fasika",
    date: "2028-04-16",
    where: "Homes and churches",
    blurb: "Easter ends the 55-day fast with a midnight service and a big shared meal.",
  },
  {
    name: "Enkutatash",
    date: "2028-09-11",
    where: "Nationwide",
    blurb: "New Year as the rains end, with yellow Meskel daisies and children singing door to door.",
  },
  {
    name: "Meskel",
    date: "2028-09-27",
    where: "Meskel Square, Addis Ababa",
    blurb: "The Demera bonfire is lit on the eve to mark the finding of the True Cross. UNESCO-listed.",
  },
];

export function upcomingFestivals(today: string, count = 3): Festival[] {
  return FESTIVALS.filter((f) => f.date >= today).slice(0, count);
}

/** "Sara Mekonnen" → "Sara M." — enough to be real, not enough to identify. */
export function shortGuestName(name: string | undefined | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Endebeto guest";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
