import { useState, useEffect, useRef, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import HomeExperienceRail from "@/components/landing/HomeExperienceRail";
import HomeHowItWorks from "@/components/landing/HomeHowItWorks";
import HomeFestivalCalendar from "@/components/landing/HomeFestivalCalendar";
import HomeGuestReviews from "@/components/landing/HomeGuestReviews";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

/* ─── static data ─────────────────────────────────────── */

const HERO_SLIDE_INTERVAL_MS = 7000;
const HERO_CROSSFADE_MS = 750;
const HERO_COPY_CROSSFADE_MS = 250;

const heroSlides = [
  {
    image: "/imgs/hero.webp",
    caption: "Coffee ceremony",
    title: "The Ethiopian Coffee Ceremony",
    description:
      "Sit with local hosts who pour from the traditional jebena. Weave conversation into every cup, and experience warmth like never before.",
  },
  {
    image: "/imgs/hero-3.webp",
    caption: "Addis Ababa at night",
    title: "Addis Ababa After Dark",
    description:
      "From dazzling city lights to hidden garden paths, discover urban experiences that pair modern energy with Ethiopian hospitality.",
  },
  {
    image: "/imgs/hero-2.webp",
    caption: "Omo Valley, southern Ethiopia",
    title: "Deep Cultural Encounters",
    description:
      "Experience the profound heritage of Ethiopia's diverse communities. Share intimate moments and learn traditions passed down for centuries.",
  },
];

/** Claims here must stay true for every listing; see HomeHowItWorks for the rules. */
const whyFeatures = [
  {
    image: "/imgs/why-you-choose-us-4.jpg",
    title: "Hosted by locals",
    desc: "Spend the day with someone who grew up with the places and traditions they share.",
  },
  {
    image: "/imgs/chapter2-host.jpg",
    title: "No surprises",
    desc: "See the duration, price and what's included before you book.",
  },
  {
    image: "/imgs/why-you-choose-us.jpg",
    title: "Known group size",
    desc: "Every listing caps its group, so you know how many people will share the day.",
  },
];

/* ─── page ─────────────────────────────────────────────── */

const Index = () => {
  const { user } = useAuth();
  /** Landing CTA is for guests / non-hosts; hide for admins and approved hosts */
  const showBecomeHostCta = !(
    user?.role === "admin" || user?.hostStatus === "approved"
  );

  const [current, setCurrent] = useState(0);
  const [heroCopyIndex, setHeroCopyIndex] = useState(0);
  const [heroCopyVisible, setHeroCopyVisible] = useState(true);
  const [heroPaused, setHeroPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [baseIdx, setBaseIdx] = useState(0);
  const [overlayIdx, setOverlayIdx] = useState(0);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const lastCrossfadeAt = useRef<number | null>(null);
  const pendingHeroFadeRef = useRef(false);
  const heroOverlayImgRef = useRef<HTMLImageElement | null>(null);

  const beginHeroOverlayFade = () => {
    requestAnimationFrame(() => setOverlayVisible(true));
  };

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduceMotion(motion.matches);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!reduceMotion) return;
    setOverlayVisible(false);
    setBaseIdx(current);
    setOverlayIdx(current);
    lastCrossfadeAt.current = current;
  }, [reduceMotion, current]);

  useEffect(() => {
    if (reduceMotion) {
      setHeroCopyIndex(current);
      setHeroCopyVisible(true);
      return;
    }
    if (heroCopyIndex === current) return;

    setHeroCopyVisible(false);
    const timer = window.setTimeout(() => {
      setHeroCopyIndex(current);
      requestAnimationFrame(() => setHeroCopyVisible(true));
    }, HERO_COPY_CROSSFADE_MS);
    return () => window.clearTimeout(timer);
  }, [current, heroCopyIndex, reduceMotion]);

  const autoplay = !reduceMotion && !heroPaused;

  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(() => {
      setCurrent((index) => (index + 1) % heroSlides.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [autoplay]);

  const goToSlide = (index: number) => {
    setHeroPaused(true);
    setCurrent((index + heroSlides.length) % heroSlides.length);
  };

  useEffect(() => {
    if (reduceMotion) return;
    if (lastCrossfadeAt.current === null) {
      lastCrossfadeAt.current = current;
      return;
    }
    if (lastCrossfadeAt.current === current) return;
    lastCrossfadeAt.current = current;
    setOverlayVisible(false);
    pendingHeroFadeRef.current = true;
    setOverlayIdx(current);
  }, [current, reduceMotion]);

  useLayoutEffect(() => {
    if (reduceMotion || !pendingHeroFadeRef.current) return;
    const image = heroOverlayImgRef.current;
    if (image?.complete && image.naturalHeight > 0) {
      pendingHeroFadeRef.current = false;
      beginHeroOverlayFade();
    }
  }, [overlayIdx, reduceMotion]);

  const onHeroOverlayImgSettled = () => {
    if (!pendingHeroFadeRef.current || reduceMotion) return;
    pendingHeroFadeRef.current = false;
    beginHeroOverlayFade();
  };

  useEffect(() => {
    if (reduceMotion || !overlayVisible) return;
    const id = window.setTimeout(() => {
      setBaseIdx(overlayIdx);
      setOverlayVisible(false);
    }, HERO_CROSSFADE_MS);
    return () => window.clearTimeout(id);
  }, [overlayVisible, overlayIdx, reduceMotion]);

  useEffect(() => {
    const nextImage = new Image();
    nextImage.src = heroSlides[(current + 1) % heroSlides.length].image;
  }, [current]);

  const ctaReveal = useScrollReveal<HTMLDivElement>(0.2);
  const imgPosition = "object-cover object-[center_35%] lg:object-[70%_center]";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* ── Hero ── */}
      <section
        className="relative isolate min-h-[100svh] overflow-hidden bg-[#17130e]"
        aria-labelledby="home-hero-title"
      >
        <div className="absolute inset-0 bg-slate-900" aria-hidden />
        <div className="absolute inset-0 z-0" aria-hidden>
          {reduceMotion ? (
            <img
              src={heroSlides[current].image}
              alt=""
              className={cn("h-full w-full", imgPosition)}
              loading="eager"
              decoding="async"
            />
          ) : (
            <>
              <img
                src={heroSlides[baseIdx].image}
                alt=""
                className={cn("absolute inset-0 z-0 h-full w-full", imgPosition)}
                loading="eager"
                decoding="async"
              />
              <img
                ref={heroOverlayImgRef}
                src={heroSlides[overlayIdx].image}
                alt=""
                className={cn(
                  "absolute inset-0 z-10 h-full w-full ease-in-out motion-reduce:transition-none",
                  imgPosition,
                  overlayVisible ? "opacity-100" : "opacity-0",
                )}
                style={{
                  transitionDuration: `${HERO_CROSSFADE_MS}ms`,
                  transitionProperty: "opacity",
                }}
                loading="lazy"
                decoding="async"
                onLoad={onHeroOverlayImgSettled}
                onError={onHeroOverlayImgSettled}
              />
            </>
          )}
        </div>

        {/* Darken the copy side for readability across the rotating photos. */}
        <div
          className="pointer-events-none absolute inset-0 z-[1] bg-black/55 lg:bg-gradient-to-r lg:from-black/80 lg:via-black/50 lg:to-black/20"
          aria-hidden
        />

        <div className="relative z-10 flex min-h-[100svh] w-full flex-col justify-center px-5 pb-12 pt-[calc(var(--header-stack)+1rem)] sm:px-8 lg:translate-y-[9vh] lg:px-[6vw]">
          <div className="w-full">
            <div className="flex max-w-[900px] flex-col items-center text-center text-white md:items-start md:text-left">
              <div
                className={`transition-opacity duration-300 motion-reduce:transition-none ${heroCopyVisible ? "opacity-100" : "opacity-0"}`}
                aria-live="polite"
                aria-atomic="true"
              >
                <h1
                  id="home-hero-title"
                  className="mb-5 max-w-[900px] font-headline text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl md:text-7xl xl:text-[5.5rem]"
                >
                  {heroSlides[heroCopyIndex].title}
                </h1>
                <p className="mb-8 max-w-[700px] font-body text-lg leading-relaxed text-white/90 sm:text-xl md:text-2xl lg:mb-10">
                  {heroSlides[heroCopyIndex].description}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 md:justify-start">
                <Button
                  asChild
                  className="h-12 rounded-xl bg-[#f5a000] px-5 text-sm font-bold text-black shadow-md shadow-black/15 hover:bg-[#ffb11b] sm:px-6 sm:text-base"
                >
                  <Link to="/experiences">
                    Browse Experiences <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
                {showBecomeHostCta && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 rounded-xl border border-white/40 bg-white/15 px-5 text-sm font-semibold text-white shadow-sm backdrop-blur-md hover:border-white/70 hover:bg-white/25 hover:text-white sm:px-6 sm:text-base"
                  >
                    <Link to="/become-host">Become a Host</Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          role="group"
          className="absolute bottom-5 right-5 z-20 flex items-center gap-2 rounded-full border border-white/20 bg-black/25 p-1.5 text-white shadow-lg backdrop-blur-md md:bottom-8 md:right-8"
          aria-label="Background photo controls"
        >
          <button
            type="button"
            onClick={() => goToSlide(current - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5 px-1" role="group" aria-label="Choose a photo">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.image}
                type="button"
                onClick={() => goToSlide(index)}
                className={cn(
                  "h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  current === index ? "w-6 bg-accent" : "w-1.5 bg-white/65 hover:bg-white",
                )}
                aria-label={`Show photo: ${slide.caption}`}
                aria-pressed={current === index}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => goToSlide(current + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Next photo"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {!reduceMotion ? (
            <>
              <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden />
              <button
                type="button"
                onClick={() => setHeroPaused((paused) => !paused)}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                aria-label={heroPaused ? "Play background photos" : "Pause background photos"}
                aria-pressed={heroPaused}
              >
                {heroPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            </>
          ) : null}
        </div>
      </section>

      {/* ── Real, bookable sessions (hidden when the catalog is empty) ── */}
      <HomeExperienceRail />

      {/* ── What makes Endebeto different ── */}
      <section className="bg-white py-14 dark:bg-night-900 md:py-20">
        <div className="container">
          <div className="mb-8 max-w-2xl md:mb-10">
            <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60 dark:text-accent">
              The Endebeto difference
            </p>
            <h2 className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-night-100 sm:text-4xl">
              More than a place to visit
            </h2>
            <p className="mt-3 text-base leading-relaxed text-on-surface-variant dark:text-night-300 md:text-lg">
              Find experiences with the people, traditions, and details that make a day in Ethiopia memorable.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {whyFeatures.map(({ image, title, desc }) => (
              <article
                key={title}
                className="group relative min-h-[300px] overflow-hidden rounded-2xl bg-primary sm:min-h-[340px]"
              >
                <img
                  src={image}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                  <h3 className="font-headline text-xl font-bold text-white md:text-2xl">
                    {title}
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/85 md:text-base">
                    {desc}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works + what we check ── */}
      <HomeHowItWorks />

      {/* ── Festival dates (next three, computed from today) ── */}
      <HomeFestivalCalendar />

      {/* ── Real guest reviews (hidden until there are enough) ── */}
      <HomeGuestReviews />

      {showBecomeHostCta && (
        <section className="bg-[#f5f7f5] py-12 dark:bg-night-950 md:py-16">
          <div className="container">
            <div
              ref={ctaReveal.ref}
              className={`grid overflow-hidden rounded-3xl bg-white shadow-sm reveal dark:bg-night-900 md:grid-cols-2 ${ctaReveal.isVisible ? "visible" : ""}`}
            >
              <div className="relative min-h-[250px] bg-primary md:min-h-[360px]">
                <img
                  src="/imgs/dorze.jpg"
                  alt="A smiling woman in a striped red shawl holding a basket of raw cotton"
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="flex flex-col items-start justify-center p-7 sm:p-9 md:p-10 lg:p-12">
                <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.16em] text-primary/60 dark:text-accent">
                  For local hosts
                </p>
                <h2 className="font-headline text-2xl font-extrabold leading-tight text-primary dark:text-night-100 sm:text-3xl">
                  Bring your story to Endebeto
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-on-surface-variant dark:text-night-300 sm:text-base">
                  Share your coffee, your kitchen, your neighbourhood or your craft. Set your own
                  schedule and price, and get paid through Endebeto.
                </p>
                <Button asChild className="mt-6 h-auto rounded-full px-6 py-3 font-headline text-sm font-bold">
                  <Link to="/become-host">Become a Host</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}
      <Footer />
    </div>
  );
};

export default Index;
