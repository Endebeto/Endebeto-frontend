import { BadgeCheck, CalendarCheck, CreditCard, IdCard, MessageCircle, Search, ShieldCheck, Undo2 } from "lucide-react";

const STEPS = [
  {
    icon: Search,
    title: "Choose an experience",
    desc: "Browse by place, theme or date. Each listing shows the duration, group size, price and what's included.",
  },
  {
    icon: CreditCard,
    title: "Book and pay securely",
    desc: "Pick a session and pay in birr through Chapa's secure checkout. Your booking appears in My Bookings right away.",
  },
  {
    icon: MessageCircle,
    title: "Meet your host",
    desc: "Ask your host anything through Endebeto, before or after you book, then meet them at the time and place on your booking.",
  },
] as const;

/**
 * Each claim mirrors something the product enforces. Keep it that way:
 * - host applications carry national ID documents and need admin approval
 *   (hostApplicationModel.media, AdminHostApplications)
 * - experiences are public only once status is "approved" (experienceCatalogController)
 * - the cancellation window is host-chosen and shown on the listing (cancellationPolicy.ts);
 *   it can be "none", so never promise free cancellation on everything
 * - reviews need a paid booking whose date has passed (reviewController)
 */
const PROMISES = [
  {
    icon: IdCard,
    title: "ID-checked hosts",
    desc: "Hosts apply with a national ID, and our team reviews every application.",
  },
  {
    icon: BadgeCheck,
    title: "Reviewed listings",
    desc: "Every experience is checked before it goes live.",
  },
  {
    icon: Undo2,
    title: "Cancellation terms up front",
    desc: "Each listing states its free-cancellation window before you pay.",
  },
  {
    icon: ShieldCheck,
    title: "Reviews from real guests",
    desc: "Only guests who booked, paid and attended can leave a review.",
  },
] as const;

export default function HomeHowItWorks() {
  return (
    <section
      aria-labelledby="home-how-title"
      className="bg-[#f5f7f5] py-14 dark:bg-night-950 md:py-20"
    >
      <div className="container">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60">
              How it works
            </p>
            <h2
              id="home-how-title"
              className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-night-100 sm:text-4xl"
            >
              From browsing to coffee in three steps
            </h2>
            <ol className="mt-8 space-y-6">
              {STEPS.map(({ icon: Icon, title, desc }, i) => (
                <li key={title} className="flex gap-4">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                    <Icon className="h-5 w-5" aria-hidden />
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent font-headline text-[10px] font-extrabold text-accent-foreground ring-2 ring-[#f5f7f5] dark:ring-night-950">
                      {i + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold text-primary dark:text-night-100">
                      {title}
                    </h3>
                    <p className="mt-1 max-w-xl text-sm leading-relaxed text-on-surface-variant dark:text-night-300 md:text-base">
                      {desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full rounded-3xl bg-primary p-7 text-white shadow-sm dark:bg-primary-container md:p-8">
              <p className="inline-flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-accent">
                <CalendarCheck className="h-4 w-4" aria-hidden />
                Booked with care
              </p>
              <ul className="mt-6 space-y-5">
                {PROMISES.map(({ icon: Icon, title, desc }) => (
                  <li key={title} className="flex gap-3">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                    <div>
                      <p className="font-headline text-sm font-bold">{title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-white/80">{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-7 border-t border-white/15 pt-5 text-xs leading-relaxed text-white/70">
                Something not right? Write to{" "}
                <a
                  href="mailto:support@endebeto.com"
                  className="font-bold text-white underline-offset-4 hover:underline"
                >
                  support@endebeto.com
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
