import { useEffect, useMemo } from "react";
import { ArrowDown, ArrowUpDown, Loader2 } from "lucide-react";
import { ExperienceBrowseCard } from "@/components/experiences-browse/ExperienceBrowseCard";
import { ExperiencesBrowseSkeletonCard } from "@/components/experiences-browse/ExperiencesBrowseSkeletonCard";
import { Button } from "@/components/ui/button";
import type { ExperiencesBrowseVM } from "@/hooks/useExperiencesBrowse";
import { matchesExperienceCollection } from "@/lib/experienceCollections";

type Props = { browse: ExperiencesBrowseVM };

export function ExperiencesBrowseResults({ browse }: Props) {
  const {
    pageSize,
    pageItems,
    sortOptions,
    sortBy,
    setSortBy,
    showListSkeletons,
    noMatches,
    unfilteredEmpty,
    collection,
    collectionActive,
    collectionTitle,
    totalCount,
    showSummaryBar,
    clearAll,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = browse;

  const visibleItems = useMemo(
    () => collectionActive
      ? pageItems.filter((experience) => matchesExperienceCollection(experience, collection))
      : pageItems,
    [collection, collectionActive, pageItems],
  );

  useEffect(() => {
    if (
      collectionActive &&
      !showListSkeletons &&
      visibleItems.length === 0 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [collectionActive, fetchNextPage, hasNextPage, isFetchingNextPage, showListSkeletons, visibleItems.length]);

  const collectionEmpty = collectionActive && !showListSkeletons && visibleItems.length === 0 && !hasNextPage;
  const showEmptyState = noMatches || collectionEmpty;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/25 pb-3">
        <div>
          <h2 className="font-headline text-lg font-extrabold text-primary">
            {collectionActive ? collectionTitle : "Filtered experiences"}
          </h2>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {collectionActive
              ? `${visibleItems.length}${hasNextPage ? "+" : ""} shown${hasNextPage ? " so far" : ""}`
              : `${totalCount} experience${totalCount === 1 ? "" : "s"} found`}
          </p>
        </div>
        <label className="flex h-10 items-center gap-2 rounded-xl border border-outline-variant/40 bg-card px-3 text-primary shadow-sm focus-within:ring-2 focus-within:ring-primary/20">
          <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Sort experiences</span>
          <select
            aria-label="Sort experiences"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="max-w-[10.5rem] cursor-pointer bg-transparent font-headline text-xs font-bold outline-none sm:max-w-none"
          >
            {sortOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {showListSkeletons
          ? Array.from({ length: pageSize }).map((_, i) => (
              <ExperiencesBrowseSkeletonCard key={i} compact />
            ))
          : visibleItems.map((exp) => <ExperienceBrowseCard key={exp._id} exp={exp} compact />)}
      </div>

      {showEmptyState && (
        <div className="py-20 text-center">
          <p className="text-on-surface-variant text-sm mb-3">
            {collectionActive
              ? "No experiences match this collection and your filters."
              : unfilteredEmpty
              ? "No experiences are currently scheduled. Check back soon!"
              : "No experiences match your filters."}
          </p>
          {showSummaryBar && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-bold text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {!showEmptyState && hasNextPage ? (
        <div className="mt-10 flex justify-center">
          <Button
            type="button"
            variant="outline"
            className="min-w-[12rem] gap-2 border-outline-variant/50 font-headline text-sm font-semibold"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Loading…
              </>
            ) : (
              <>
                Load more
                <ArrowDown className="h-4 w-4 opacity-70" aria-hidden />
              </>
            )}
          </Button>
        </div>
      ) : null}
    </>
  );
}
