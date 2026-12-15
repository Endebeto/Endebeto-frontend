import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { toLocalDateInput } from "@/lib/localDate";
import { upcomingFestivals } from "@/lib/homeContent";

function shiftYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return toLocalDateInput(new Date(y, m - 1, d + days));
}

export default function HomeFestivalCalendar() {
  const festivals = upcomingFestivals(toLocalDateInput(new Date()));
  if (festivals.length === 0) return null;

  return (
    <section
      aria-labelledby="home-festivals-title"
      className="bg-white py-14 dark:bg-night-900 md:py-20"
    >
      <div className="container">
        <div className="mb-8 max-w-2xl md:mb-10">
          <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60">
            Plan around the calendar
          </p>
          <h2
            id="home-festivals-title"
            className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-night-100 sm:text-4xl"
          >
            Time your trip for a celebration
          </h2>
          <p className="mt-3 text-base leading-relaxed text-on-surface-variant dark:text-night-300">
            Ethiopia keeps its own calendar, with 13 months and New Year in September. October to
            May is the dry season, and the main rains fall from June to September.
          </p>
        </div>

        <ol className="grid gap-4 md:grid-cols-3">
          {festivals.map((f) => {
            const [y, m, d] = f.date.split("-").map(Number);
            const day = new Date(y, m - 1, d);
            return (
              <li
                key={f.date}
                className="flex h-full flex-col rounded-2xl border border-outline-variant/30 bg-[#f5f7f5] p-6 dark:border-white/10 dark:bg-night-800"
              >
                <div className="mb-4 flex items-center gap-4">
                  <time
                    dateTime={f.date}
                    className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-primary text-white"
                  >
                    <span className="font-headline text-[10px] font-bold uppercase tracking-widest opacity-80">
                      {day.toLocaleDateString(undefined, { month: "short" })}
                    </span>
                    <span className="font-headline text-2xl font-extrabold leading-none">{d}</span>
                  </time>
                  <div>
                    <h3 className="font-headline text-xl font-bold text-primary dark:text-night-100">
                      {f.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant dark:text-night-400">
                      {day.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {f.where}
                    </p>
                  </div>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-on-surface-variant dark:text-night-300">
                  {f.blurb}
                </p>
                <Link
                  to={`/experiences?from=${shiftYmd(f.date, -3)}&to=${shiftYmd(f.date, 3)}`}
                  className="mt-5 inline-flex items-center gap-1 font-headline text-sm font-bold text-primary underline-offset-4 hover:underline"
                >
                  Experiences that week <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
