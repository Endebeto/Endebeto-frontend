import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { ExperienceBrowseCard } from "@/components/experiences-browse/ExperienceBrowseCard";
import { ExperiencesBrowseSkeletonCard } from "@/components/experiences-browse/ExperiencesBrowseSkeletonCard";
import { normalizeApiList } from "@/lib/normalizeApiList";
import { experiencesService, type Experience } from "@/services/experiences.service";

const RAIL_SIZE = 8;

/**
 * Real, bookable inventory on the homepage: the public catalog only returns
 * approved, unsuspended listings with a future session, soonest first.
 * Renders nothing when the catalog is empty or the request fails, so the
 * homepage never shows an empty shelf.
 */
export default function HomeExperienceRail() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["home", "upcoming-experiences", RAIL_SIZE],
    queryFn: async () => {
      const res = await experiencesService.getAll({
        limit: RAIL_SIZE,
        sort: "nextOccurrenceAt",
      });
      return normalizeApiList<Experience>(res.data);
    },
  });

  const items = data?.items ?? [];
  if (isError || (!isPending && items.length === 0)) return null;

  return (
    <section
      aria-labelledby="home-upcoming-title"
      className="bg-background py-14 md:py-20"
    >
      <div className="container">
        <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
          <div className="max-w-2xl">
            <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60">
              Coming up
            </p>
            <h2
              id="home-upcoming-title"
              className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-night-100 sm:text-4xl"
            >
              Book a date with a local host
            </h2>
            <p className="mt-3 text-base leading-relaxed text-on-surface-variant dark:text-night-300">
              Every session below has open spots and a confirmed time.
              {data && data.total > items.length
                ? ` ${data.total} experiences are open for booking right now.`
                : ""}
            </p>
          </div>
          <Link
            to="/experiences?sort=soonest"
            className="hidden shrink-0 items-center gap-1 rounded-full px-4 py-2 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary/5 dark:text-night-100 dark:hover:bg-white/10 sm:inline-flex"
          >
            See all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <ul
          className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
          aria-busy={isPending}
        >
          {isPending
            ? Array.from({ length: 4 }).map((_, i) => (
                <li
                  key={i}
                  className="w-[68vw] max-w-[16rem] shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <ExperiencesBrowseSkeletonCard />
                </li>
              ))
            : items.map((exp) => (
                <li
                  key={exp._id}
                  className="w-[68vw] max-w-[16rem] shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <ExperienceBrowseCard exp={exp} />
                </li>
              ))}
        </ul>

        <Link
          to="/experiences?sort=soonest"
          className="mt-4 inline-flex items-center gap-1 font-headline text-sm font-bold text-primary dark:text-night-100 sm:hidden"
        >
          See all experiences <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
