import {
  Banknote,
  Calendar,
  ArrowUpDown,
  Search,
  Star,
  Tag,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ExperiencesBrowseVM } from "@/hooks/useExperiencesBrowse";

type Props = { browse: ExperiencesBrowseVM; onOpenFilters?: () => void };

export function ExperiencesBrowseHeader({ browse, onOpenFilters }: Props) {
  const {
    locationQ,
    setLocationQ,
    minPrice,
    setMinPrice,
    maxPriceFilter,
    setMaxPriceFilter,
    minRating,
    setMinRating,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    setFiltersOpen,
    catalogMax,
    totalCount,
    locationActive,
    collectionActive,
    collectionTitle,
    setCollection,
    sortActive,
    sortBy,
    setSortBy,
    priceActive,
    ratingActive,
    dateActive,
    showSummaryBar,
    narrowFiltersCount,
  } = browse;

  return (
    <header className="mb-4 pt-3">
      <div className="max-w-2xl">
        <h1 className="font-headline text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
          Curated <span className="text-on-tertiary-container">Heritage</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm leading-5 text-on-surface-variant">
          Explore Ethiopia with local hosts.
        </p>
      </div>

      <div className="mt-3 flex items-center border-b border-outline-variant/30 pb-3">
          <Button
            type="button"
            aria-label="Find experiences and open search filters"
            className="h-11 gap-2.5 rounded-xl bg-primary px-5 font-headline text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:ring-offset-2"
            onClick={() => (onOpenFilters ? onOpenFilters() : setFiltersOpen(true))}
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            Find
            {narrowFiltersCount > 0 ? (
              <span className="rounded-full bg-tertiary-fixed px-1.5 py-0.5 text-[10px] font-extrabold text-on-tertiary-fixed">
                {narrowFiltersCount}
              </span>
            ) : null}
          </Button>
      </div>

      {showSummaryBar ? (
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
          {locationActive ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-[10px] text-primary">
              <Search className="h-2.5 w-2.5 shrink-0 opacity-90" aria-hidden />
              {locationQ}
              <button type="button" onClick={() => setLocationQ("")}>
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {collectionActive ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-tertiary-fixed/60 px-2 py-0.5 font-semibold text-[10px] text-on-tertiary-fixed">
              <Tag className="h-2.5 w-2.5 shrink-0" aria-hidden />
              {collectionTitle}
              <button type="button" aria-label="Clear collection" onClick={() => setCollection(null)}>
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {priceActive ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-[10px] text-primary">
              <Banknote className="h-2.5 w-2.5 shrink-0 opacity-90" aria-hidden />
              {minPrice.toLocaleString()}–{(maxPriceFilter || catalogMax).toLocaleString()} ETB
              <button
                type="button"
                onClick={() => {
                  setMinPrice(0);
                  setMaxPriceFilter(0);
                }}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {sortActive ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-[10px] text-primary">
              <ArrowUpDown className="h-2.5 w-2.5 shrink-0" aria-hidden />
              {sortBy}
              <button type="button" aria-label="Clear sorting" onClick={() => setSortBy("Newest First")}>
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {ratingActive ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-[10px] text-primary">
              <Star className="h-2.5 w-2.5 shrink-0 opacity-90" aria-hidden />
              {minRating}+
              <button type="button" onClick={() => setMinRating(0)}>
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {dateActive ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-[10px] text-primary">
              <Calendar className="h-2.5 w-2.5 shrink-0 opacity-90" aria-hidden />
              {dateFrom || "…"} – {dateTo || "…"}
              <button
                type="button"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {!collectionActive ? (
            <span className="ml-1 shrink-0 self-center text-[10px] text-on-surface-variant">
              {totalCount} result{totalCount !== 1 ? "s" : ""}
            </span>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
