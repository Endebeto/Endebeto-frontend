import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Star } from "lucide-react";
import api from "@/lib/api";
import { normalizeApiList } from "@/lib/normalizeApiList";
import { shortGuestName } from "@/lib/homeContent";

type HomeReview = {
  _id: string;
  review: string;
  rating: number;
  experience: string;
  createdAt: string;
  user?: { _id: string; name?: string } | null;
};

const MIN_REVIEWS_TO_SHOW = 3;
const MAX_REVIEWS = 3;
/** Skip one-word reviews ("Great!") so the section carries real detail. */
const MIN_TEXT_LENGTH = 40;

/**
 * Real reviews only. The API accepts a review only from a guest with a paid
 * booking whose session date has passed (reviewController.validateBookingForReview),
 * so every quote here is from someone who went.
 *
 * Deliberately the most recent reviews at ANY rating: picking only 4–5★ quotes
 * for a showcase is "presenting reviews in a misleading way" under the UK DMCC
 * Act (CMA208) and review suppression under the US FTC rule (16 CFR 465).
 * How reviews are collected is stated on the page (EU Omnibus, UCPD art. 7(6)).
 * Hidden until there are enough to show.
 */
export default function HomeGuestReviews() {
  const { data } = useQuery({
    queryKey: ["home", "recent-reviews"],
    queryFn: async () => {
      const res = await api.get("/reviews", {
        params: {
          sort: "-createdAt",
          limit: 12,
        },
      });
      return normalizeApiList<HomeReview>(res.data).items;
    },
  });

  const reviews = (data ?? [])
    .filter((r) => r.review?.trim().length >= MIN_TEXT_LENGTH)
    .slice(0, MAX_REVIEWS);

  if (reviews.length < MIN_REVIEWS_TO_SHOW) return null;

  return (
    <section
      aria-labelledby="home-reviews-title"
      className="bg-[#f5f7f5] py-14 dark:bg-night-950 md:py-20"
    >
      <div className="container">
        <div className="mb-8 max-w-2xl md:mb-10">
          <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60">
            From guests who went
          </p>
          <h2
            id="home-reviews-title"
            className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-night-100 sm:text-4xl"
          >
            Stories worth bringing home
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-on-surface-variant dark:text-night-300">
            The latest reviews, at every rating. Only guests who paid for a booking
            can review it, and only after the date has passed.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {reviews.map((r) => (
            <article
              key={r._id}
              className="flex h-full flex-col rounded-2xl border border-outline-variant/25 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-night-900 md:p-7"
            >
              <div
                className="mb-3 flex gap-0.5 text-amber-500"
                role="img"
                aria-label={`${r.rating} out of 5 stars`}
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < r.rating ? "fill-current" : "opacity-30"}`}
                    aria-hidden
                  />
                ))}
              </div>
              <blockquote className="line-clamp-6 flex-1 font-body text-base leading-relaxed text-on-surface-variant dark:text-night-200">
                “{r.review.trim()}”
              </blockquote>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-outline-variant/25 pt-4 dark:border-white/10">
                <div>
                  <p className="font-headline text-sm font-bold text-primary dark:text-night-100">
                    {shortGuestName(r.user?.name)}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-on-surface-variant dark:text-night-400">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
                    Booked on Endebeto
                    {r.createdAt
                      ? ` · ${new Date(r.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}`
                      : ""}
                  </p>
                </div>
                <Link
                  to={`/experiences/${r.experience}`}
                  className="shrink-0 font-headline text-xs font-bold text-primary underline-offset-4 hover:underline"
                >
                  See experience
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
