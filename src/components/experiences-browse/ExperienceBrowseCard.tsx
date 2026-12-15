import { Link } from "react-router-dom";
import { MapPin, Star, Ticket } from "lucide-react";
import { cn } from "@/lib/utils";
import { EXPERIENCE_BROWSE_COMPACT_CARD_ASPECT } from "@/components/experiences-browse/experiencesBrowseConstants";
import type { Experience } from "@/services/experiences.service";

function formatLocation(exp: Experience): string {
  const city = exp.city?.trim();
  return city && !exp.location.toLowerCase().includes(city.toLowerCase())
    ? `${exp.location} · ${city}`
    : exp.location;
}

export function ExperienceBrowseCard({
  exp,
  compact = false,
}: {
  exp: Experience;
  compact?: boolean;
}) {
  const soldOut = exp.isSoldOut === true;
  const discountedPrice =
    typeof exp.priceDiscount === "number" &&
    exp.priceDiscount >= 0 &&
    exp.priceDiscount < exp.price
      ? exp.priceDiscount
      : null;
  const fewLeft =
    !soldOut &&
    typeof exp.spotsLeft === "number" &&
    exp.spotsLeft > 0 &&
    exp.spotsLeft <= 3;
  const hasRating =
    exp.ratingsQuantity > 0 && typeof exp.ratingsAverage === "number";
  const badge = soldOut
    ? null
    : discountedPrice !== null
      ? `${Math.round(((exp.price - discountedPrice) / exp.price) * 100)}% off`
      : hasRating && exp.ratingsAverage >= 4.9
        ? "Top rated"
        : hasRating && exp.ratingsAverage >= 4.7
          ? "Popular"
          : null;

  return (
    <Link
      to={`/experiences/${exp._id}`}
      aria-label={`${exp.title}, ${formatLocation(exp)}, ${(discountedPrice ?? exp.price).toLocaleString()} ETB per person${soldOut ? ", sold out" : ""}`}
      className={cn(
        "group flex min-w-0 flex-col rounded-2xl text-primary",
        "transition-all duration-300 hover:-translate-y-0.5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
      )}
    >
      <div
        className={cn(
          "relative isolate w-full overflow-hidden rounded-2xl bg-surface-container shadow-sm ring-1 ring-black/5",
        compact ? EXPERIENCE_BROWSE_COMPACT_CARD_ASPECT : "aspect-[4/5]",
        )}
      >
        <img
          src={exp.imageCover}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out",
            soldOut ? "grayscale-[60%]" : "group-hover:scale-105",
          )}
        />
        {soldOut || badge || fewLeft ? (
          <div className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3">
            {soldOut ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/90 px-2 py-1 font-headline text-[9px] font-bold uppercase tracking-wider text-white shadow-sm backdrop-blur-sm">
                <Ticket className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden />
                Sold out
              </span>
            ) : null}
            {badge ? (
              <span className="rounded-full bg-tertiary-fixed/95 px-2 py-1 font-headline text-[9px] font-bold uppercase tracking-wider text-on-tertiary-fixed shadow-sm backdrop-blur-sm">
                {badge}
              </span>
            ) : null}
            {fewLeft ? (
              <span className="rounded-full bg-amber-500/95 px-2 py-1 font-headline text-[9px] font-bold uppercase tracking-wider text-white shadow-sm backdrop-blur-sm">
                {exp.spotsLeft} left
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="min-w-0 px-1 pt-2 pb-1 sm:px-2 sm:pt-2.5">
        <h3 className="line-clamp-2 font-headline text-sm font-extrabold leading-snug sm:text-[15px]">
          {exp.title}
        </h3>

        <p className="mt-1 flex items-center gap-1 text-[11px] text-primary/70">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">{formatLocation(exp)}</span>
          <span aria-hidden className="text-primary/40">•</span>
          <span className="shrink-0">{exp.duration}</span>
        </p>

        <div className="mt-1.5 flex min-w-0 items-baseline justify-between gap-1.5">
          <p className="flex min-w-0 items-baseline gap-1">
            <span className={cn("shrink-0 font-headline text-sm font-black leading-none", soldOut && "text-primary/50")}>
              {(discountedPrice ?? exp.price).toLocaleString()}
              <span className="ml-0.5 text-[10px] font-bold">ETB</span>
            </span>
            {discountedPrice !== null ? (
              <span className="text-[10px] text-primary/50 line-through">
                {exp.price.toLocaleString()}
              </span>
            ) : null}
            <span className="truncate text-[10px] text-primary/65">/ person</span>
          </p>
          {hasRating ? (
            <span className="inline-flex shrink-0 items-center gap-1 font-headline text-[10px] font-bold text-primary">
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-hidden />
              {exp.ratingsAverage.toFixed(1)}
            </span>
          ) : <span className="font-headline text-[9px] font-bold uppercase tracking-wider text-primary/60">New</span>}
        </div>
      </div>
    </Link>
  );
}
