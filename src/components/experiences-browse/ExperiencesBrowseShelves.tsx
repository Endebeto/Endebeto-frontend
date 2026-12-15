import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Loader2 } from "lucide-react";
import { ExperienceBrowseCard } from "@/components/experiences-browse/ExperienceBrowseCard";
import { ExperiencesBrowseSkeletonCard } from "@/components/experiences-browse/ExperiencesBrowseSkeletonCard";
import { Button } from "@/components/ui/button";
import { EXPERIENCE_COLLECTIONS, sortExperienceCollection, type ExperienceCollectionSlug } from "@/lib/experienceCollections";
import type { ExperiencesBrowseVM } from "@/hooks/useExperiencesBrowse";
import type { Experience } from "@/services/experiences.service";

/** Experience cards shown in each shelf before its collection link. */
const SHELF_STEP = 6;

type Shelf = {
  slug: ExperienceCollectionSlug;
  title: string;
  description: string;
  experiences: Experience[];
};

function buildShelves(experiences: Experience[]): Shelf[] {
  return EXPERIENCE_COLLECTIONS.map((collection) => ({
    ...collection,
    experiences: sortExperienceCollection(experiences, collection.slug),
  }));
}

const ROW_CLASS =
  "-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:scroll-px-0 sm:px-0";
const ITEM_CLASS = "w-[54vw] max-w-[11.5rem] shrink-0 snap-start sm:w-[13rem]";
const TILE_CLASS =
  "group block w-full cursor-pointer overflow-hidden rounded-2xl text-center transition-all duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
function TileContent({ images }: { images: string[] }) {
  const photoPositions = [
    "left-[2.5rem] top-0 z-0 rotate-[-4deg]",
    "left-[4.5rem] top-3 z-10 rotate-[7deg]",
    "left-1 top-7 z-20 rotate-[-9deg]",
  ];

  return (
    <div className="relative isolate flex aspect-square w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl border border-transparent bg-transparent p-3.5 text-center transition-all duration-300">
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 grid grid-cols-3 opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 group-focus-visible:opacity-100">
        {images.slice(0, 3).map((src, index) => (
          <img
            key={`blur-${src}-${index}`}
            src={src}
            alt=""
            loading="lazy"
            className="h-full w-full scale-110 object-cover blur-md transition-transform duration-700 ease-out group-hover:scale-100"
          />
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-black/15 opacity-0 backdrop-blur-[2px] transition-opacity duration-500 ease-out group-hover:opacity-100 group-focus-visible:opacity-100" />
      <div aria-hidden className="relative z-20 h-36 w-44 max-w-full">
        {images.slice(0, 3).map((src, index) => (
          <img
            key={`${src}-${index}`}
            src={src}
            alt=""
            loading="lazy"
            className={`absolute h-[6.5rem] w-[6.5rem] rounded-xl border-[3px] border-white object-cover shadow-md dark:border-night-800 transition-transform duration-500 ease-out group-hover:scale-105 ${photoPositions[index]}`}
          />
        ))}
        <span className="absolute left-1/2 top-[68%] z-30 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap font-headline text-base font-extrabold text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)] transition-transform duration-500 ease-out group-hover:scale-110 active:scale-95">
          Explore more
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </div>
    </div>
  );
}

function ExperienceShelf({ shelf, moreOnServer }: { shelf: Shelf; moreOnServer: boolean }) {
  const id = `experience-shelf-${shelf.slug}`;

  const total = shelf.experiences.length;
  const shown = shelf.experiences.slice(0, SHELF_STEP);
  const remaining = total - shown.length;
  const previewImages = (remaining > 0
    ? shelf.experiences.slice(shown.length, shown.length + 3)
    : shelf.experiences.slice(-3)
  ).map((exp) => exp.imageCover).filter(Boolean);
  const viewAllHref = `/experiences?collection=${shelf.slug}`;

  return (
    <section aria-labelledby={`${id}-title`} className="mb-7">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 id={`${id}-title`} className="font-headline text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
            {shelf.title}
          </h2>
          <p className="mt-1 text-xs text-on-surface-variant sm:text-sm">{shelf.description}</p>
        </div>
        <Link
          to={viewAllHref}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 font-headline text-xs font-bold text-primary transition-colors hover:bg-primary/5"
        >
          See all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <ul id={id} className={ROW_CLASS}>
        {shown.map((exp) => (
          <li key={exp._id} className={`${ITEM_CLASS} animate-in fade-in-0 duration-300`}>
            <ExperienceBrowseCard exp={exp} compact />
          </li>
        ))}

        {remaining > 0 || (moreOnServer && total >= SHELF_STEP) ? (
          <li className={ITEM_CLASS}>
            <Link to={viewAllHref} className={TILE_CLASS} aria-label={`Explore all ${shelf.title} experiences`}>
              <TileContent images={previewImages} />
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}

export function ExperiencesBrowseShelves({ browse }: { browse: ExperiencesBrowseVM }) {
  const {
    showListSkeletons,
    noMatches,
    unfilteredEmpty,
    clearAll,
    pageItems,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = browse;

  const shelves = useMemo(() => buildShelves(pageItems), [pageItems]);

  if (showListSkeletons) {
    return (
      <div className="space-y-10" aria-busy="true">
        {Array.from({ length: 3 }).map((_, row) => (
          <section key={row}>
            <div className="mb-4 h-6 w-48 animate-pulse rounded bg-surface-container" />
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 5 }).map((__, card) => (
                <div key={card} className={ITEM_CLASS}>
                  <ExperiencesBrowseSkeletonCard compact />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  if (noMatches) {
    return (
      <div className="py-20 text-center">
        <p className="mb-3 text-sm text-on-surface-variant">
          {unfilteredEmpty
            ? "No experiences are currently scheduled. Check back soon!"
            : "No experiences match your filters."}
        </p>
        {!unfilteredEmpty ? (
          <button type="button" onClick={clearAll} className="text-xs font-bold text-primary hover:underline">
            Clear filters
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      {shelves.map((shelf) =>
        shelf.experiences.length > 0 ? (
          <ExperienceShelf key={shelf.slug} shelf={shelf} moreOnServer={hasNextPage} />
        ) : null,
      )}

      {hasNextPage ? (
        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            variant="outline"
            className="min-w-[12rem] gap-2 border-outline-variant/50 font-headline text-sm font-semibold"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage ? (
              <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /><span>Loading…</span></>
            ) : (
              <>Load more experiences <ArrowDown className="h-4 w-4 opacity-70" aria-hidden /></>
            )}
          </Button>
        </div>
      ) : null}
    </>
  );
}
