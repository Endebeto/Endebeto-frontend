import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ExperiencesBrowseVM } from "@/hooks/useExperiencesBrowse";

type Props = { browse: ExperiencesBrowseVM };

const sectionTitle = "mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-on-surface-variant";
const fieldClass = "w-full rounded-xl border border-outline-variant/40 bg-surface-container px-3.5 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/65 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/15";
const chipClass = "rounded-full border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const sectionClass = "rounded-2xl border border-outline-variant/25 bg-card p-4 sm:p-5";

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ExperiencesBrowseFilterSheet({ browse }: Props) {
  const {
    locationQ, setLocationQ, category, setCategory, categoryOptions,
    minPrice, setMinPrice, maxPriceFilter, setMaxPriceFilter,
    minRating, setMinRating, dateFrom, setDateFrom, dateTo, setDateTo,
    filtersOpen, setFiltersOpen, catalogMax,
  } = browse;

  const [draft, setDraft] = useState({
    locationQ, category, minPrice, maxPrice: maxPriceFilter, minRating, dateFrom, dateTo,
  });

  useEffect(() => {
    if (!filtersOpen) return;
    setDraft({ locationQ, category, minPrice, maxPrice: maxPriceFilter, minRating, dateFrom, dateTo });
  }, [filtersOpen, locationQ, category, minPrice, maxPriceFilter, minRating, dateFrom, dateTo]);

  const pricePresets = useMemo(() => {
    const max = Math.max(0, catalogMax);
    return [
      { label: "Any price", min: 0, max },
      { label: "Under 2,000", min: 0, max: Math.min(2000, max) },
      { label: "2,000–5,000", min: Math.min(2000, max), max: Math.min(5000, max) },
      { label: "5,000+", min: Math.min(5000, max), max },
    ].filter((preset, i, all) => i === 0 || (preset.max > preset.min && all.findIndex((p) => p.min === preset.min && p.max === preset.max) === i));
  }, [catalogMax]);

  const displayedMaxPrice = draft.maxPrice || catalogMax;
  const selectedPreset = pricePresets.find((p) => p.min === draft.minPrice && p.max === displayedMaxPrice);

  const hasDraftFilters =
    draft.locationQ.trim() !== "" || draft.category.trim() !== "" || draft.minPrice > 0 ||
    (draft.maxPrice > 0 && draft.maxPrice < catalogMax) || draft.minRating > 0 ||
    draft.dateFrom !== "" || draft.dateTo !== "";

  const resetDraft = () => setDraft({
    locationQ: "", category: "", minPrice: 0, maxPrice: 0,
    minRating: 0, dateFrom: "", dateTo: "",
  });

  const applyDraft = () => {
    setLocationQ(draft.locationQ);
    setCategory(draft.category);
    setMinPrice(draft.minPrice);
    setMaxPriceFilter(draft.maxPrice);
    setMinRating(draft.minRating);
    setDateFrom(draft.dateFrom);
    setDateTo(draft.dateTo);
    setFiltersOpen(false);
  };
  const applyDates = (range: "today" | "weekend" | "month") => {
    const start = new Date();
    const end = new Date(start);
    if (range === "weekend") {
      const untilSaturday = (6 - start.getDay() + 7) % 7 || 7;
      end.setDate(start.getDate() + untilSaturday + 1);
      if (start.getDay() === 0 || start.getDay() === 6) end.setDate(start.getDate() + (start.getDay() === 6 ? 1 : 0));
    } else if (range === "month") {
      start.setDate(1);
      end.setMonth(end.getMonth() + 1, 0);
    }
    setDraft((current) => ({ ...current, dateFrom: localDate(start), dateTo: localDate(end) }));
  };

  return (
    <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-3xl border-outline-variant/30 bg-background p-0 shadow-2xl [&>button]:right-5 [&>button]:top-5">
        <DialogHeader className="border-b border-outline-variant/20 bg-card px-5 pb-4 pt-5 pr-14 text-left sm:px-7 sm:pb-5 sm:pt-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <DialogTitle className="font-headline text-xl font-extrabold">Refine your experience</DialogTitle>
              <p className="mt-1 text-sm text-muted-foreground">Choose the details that matter for your trip.</p>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          <section aria-labelledby="experience-search-label" className={sectionClass}>
            <h3 id="experience-search-label" className={sectionTitle}>Destination or keyword</h3>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="search" aria-label="Search destinations or experience keywords"
                placeholder="Try Lalibela, coffee, or hiking"
                value={draft.locationQ} onChange={(e) => setDraft((current) => ({ ...current, locationQ: e.target.value }))}
                className={cn(fieldClass, "pl-10 pr-10")} autoComplete="off"
              />
              {draft.locationQ && <button type="button" aria-label="Clear search" onClick={() => setDraft((current) => ({ ...current, locationQ: "" }))} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-1 text-lg leading-none text-muted-foreground hover:text-foreground">×</button>}
            </div>
          </section>

          <section aria-labelledby="experience-theme-label" className={sectionClass}>
            <h3 id="experience-theme-label" className={sectionTitle}>Experience theme</h3>
            <div className="flex flex-wrap gap-2">
              {["", ...categoryOptions].map((option) => {
                const active = draft.category === option;
                return <button key={option || "all"} type="button" aria-pressed={active} onClick={() => setDraft((current) => ({ ...current, category: option }))} className={cn(chipClass, active ? "border-primary bg-primary text-primary-foreground" : "border-outline-variant/35 bg-surface-container hover:border-primary/40 hover:bg-primary/5")}>{option || "All experiences"}</button>;
              })}
            </div>
          </section>

          <section aria-labelledby="experience-price-label" className={sectionClass}>
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h3 id="experience-price-label" className={cn(sectionTitle, "mb-0")}>Price per person</h3>
              <span className="text-xs text-muted-foreground">ETB</span>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {pricePresets.map((preset) => <button key={preset.label} type="button" aria-pressed={selectedPreset?.label === preset.label} onClick={() => setDraft((current) => ({ ...current, minPrice: preset.min, maxPrice: preset.label === "Any price" ? 0 : preset.max }))} className={cn(chipClass, selectedPreset?.label === preset.label ? "border-primary bg-primary text-primary-foreground" : "border-outline-variant/35 bg-surface-container hover:border-primary/40")}>{preset.label}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-muted-foreground">Minimum
                <input aria-label="Minimum price in ETB" type="number" min={0} max={draft.maxPrice} step={50} value={draft.minPrice} onChange={(e) => setDraft((current) => ({ ...current, minPrice: Math.max(0, Number(e.target.value)) }))} className={cn(fieldClass, "mt-1.5")} />
              </label>
              <label className="text-xs font-medium text-muted-foreground">Maximum
                <input aria-label="Maximum price in ETB" type="number" min={draft.minPrice} max={catalogMax} step={50} value={displayedMaxPrice} onChange={(e) => setDraft((current) => ({ ...current, maxPrice: Math.min(catalogMax, Math.max(current.minPrice, Number(e.target.value))) }))} className={cn(fieldClass, "mt-1.5")} />
              </label>
            </div>
          </section>

          <section aria-labelledby="experience-rating-label" className={sectionClass}>
            <h3 id="experience-rating-label" className={sectionTitle}>Guest rating</h3>
            <div className="flex flex-wrap gap-2">
              {[0, 3, 3.5, 4, 4.5].map((rating) => <button key={rating} type="button" aria-pressed={draft.minRating === rating} onClick={() => setDraft((current) => ({ ...current, minRating: rating }))} className={cn(chipClass, "inline-flex items-center gap-1.5", draft.minRating === rating ? "border-primary bg-primary text-primary-foreground" : "border-outline-variant/35 bg-surface-container hover:border-primary/40")}>
                {rating > 0 && <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />}{rating === 0 ? "Any rating" : `${rating}+`}
              </button>)}
            </div>
          </section>

          <section aria-labelledby="experience-date-label" className={sectionClass}>
            <h3 id="experience-date-label" className={sectionTitle}>When are you going?</h3>
            <div className="mb-3 flex flex-wrap gap-2">
              {([{ key: "today", label: "Today" }, { key: "weekend", label: "This weekend" }, { key: "month", label: "This month" }] as const).map(({ key, label }) => <button key={key} type="button" onClick={() => applyDates(key)} className={cn(chipClass, "border-outline-variant/35 bg-surface-container hover:border-primary/40")}>{label}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-muted-foreground">From
              <input aria-label="Start date" type="date" value={draft.dateFrom} onChange={(e) => setDraft((current) => ({ ...current, dateFrom: e.target.value }))} className={cn(fieldClass, "mt-1.5 px-2.5")} />
              </label>
              <label className="text-xs font-medium text-muted-foreground">To
              <input aria-label="End date" type="date" value={draft.dateTo} min={draft.dateFrom || undefined} onChange={(e) => setDraft((current) => ({ ...current, dateTo: e.target.value }))} className={cn(fieldClass, "mt-1.5 px-2.5")} />
              </label>
            </div>
          </section>

        </div>

        <div className="flex items-center gap-3 border-t border-outline-variant/20 bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="ghost" className="rounded-xl font-semibold" disabled={!hasDraftFilters} onClick={resetDraft}>Reset</Button>
          <Button type="button" className="min-h-11 min-w-0 flex-1 gap-2 rounded-xl font-headline font-bold shadow-sm" onClick={applyDraft}>
            Show experiences
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
