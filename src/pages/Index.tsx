import { useState, useEffect, useRef, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import EthiopiaExploreMap from "@/components/landing/EthiopiaExploreMap";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

/* ─── static data ─────────────────────────────────────── */

const HERO_SLIDE_INTERVAL_MS = 8000;
/** Photo crossfade between stacked hero layers */
const HERO_CROSSFADE_MS = 750;
/** Hero headline/subtitle fade (opacity + slight vertical shift) */
const HERO_TEXT_TRANSITION_MS = 420;
/** Hold full fade-out before swapping copy so change isn’t a hard snap */
const HERO_TEXT_SWAP_DELAY_MS = 170;

const heroSlides = [
  {
    image: "/imgs/hero.jpg",
    title: "The Ethiopian Coffee Ceremony",
    subtitle:
      "Sit with local hosts who pour from the traditional jebena. Weave conversation into every cup, and experience warmth like never before.",
  },
  {
    image: "/imgs/hero-1.jpg",
    title: "Journey Across the Savanna",
    subtitle:
      "Follow local guides across vast golden plains. Encounter breathtaking wildlife, deep heritage, and stories carried through generations.",
  },
  {
    image: "/imgs/hero-2.png",
    title: "Deep Cultural Encounters",
    subtitle:
      "Experience the profound heritage of Ethiopia's diverse communities. Share intimate moments and learn traditions passed down for centuries.",
  },
  {
    image: "/imgs/hero-3.png",
    title: "Addis Ababa After Dark",
    subtitle:
      "From dazzling city lights to hidden garden paths, discover urban stays and experiences that pair modern energy with authentic Ethiopian hospitality.",
  },
];

const whyFeatures = [
  {
    image: "/imgs/why-you-choose-us-4.jpg",
    title: "Local hosts",
    desc: "Learn from people who know the places and traditions firsthand.",
  },
  {
    image: "/imgs/why-you-choose-us-3.jpg",
    title: "Thoughtful plans",
    desc: "Know what each experience includes before you book.",
  },
  {
    image: "/imgs/why-you-choose-us.jpg",
    title: "Small groups",
    desc: "Make room for conversation, culture, and real connection.",
  },
];

const travelerStories = [
  {
    quote:
      "We booked a small-group church walk on Endebeto and the listing matched the day perfectly. Our host’s stories turned a sightseeing slot into a real experience.",
    name: "Sarah J.",
    sub: "Booked in London",
  },
  {
    quote:
      "The coffee-ceremony experience page spelled out timing, group size, and what was included. Showing up felt like visiting a friend, not ticking a tour box.",
    name: "Marc L.",
    sub: "Booked from Paris",
  },
  {
    quote:
      "Needed a trek experience last minute. Filters and instant booking made it easy. It became the best day we’d scheduled on the whole trip.",
    name: "Elena R.",
    sub: "Booked from Rome",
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
  const [heroPaused, setHeroPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  /** Rear layer (opaque) slide index when crossfade is enabled */
  const [baseIdx, setBaseIdx] = useState(0);
  /** Front layer slide index (fades in over base) */
  const [overlayIdx, setOverlayIdx] = useState(0);
  const [overlayVisible, setOverlayVisible] = useState(false);
  /** Which slide copy is shown (crossfades separately from `current` for smoother text). */
  const [heroCopyIdx, setHeroCopyIdx] = useState(0);
  const [heroCopyVisible, setHeroCopyVisible] = useState(true);
  /** Last slide index used for crossfade logic (avoids bogus fades / Strict Mode quirks). */
  const lastCrossfadeAt = useRef<number | null>(null);
  /** When true, wait for overlay `<img>` decode then start opacity fade (sync with bitmap). */
  const pendingHeroFadeRef = useRef(false);
  const heroOverlayImgRef = useRef<HTMLImageElement | null>(null);

  const beginHeroOverlayFade = () => {
    requestAnimationFrame(() => setOverlayVisible(true));
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!reduceMotion) return;
    setOverlayVisible(false);
    setBaseIdx(current);
    setOverlayIdx(current);
    lastCrossfadeAt.current = current;
    setHeroCopyIdx(current);
    setHeroCopyVisible(true);
  }, [reduceMotion, current]);

  /** Hero title/subtitle: fade out, swap index, fade in (no instant content swap). */
  useEffect(() => {
    if (reduceMotion) return;
    if (heroCopyIdx === current) return;
    setHeroCopyVisible(false);
    const swapId = window.setTimeout(() => {
      setHeroCopyIdx(current);
      requestAnimationFrame(() => setHeroCopyVisible(true));
    }, HERO_TEXT_SWAP_DELAY_MS);
    return () => window.clearTimeout(swapId);
  }, [current, reduceMotion, heroCopyIdx]);

  // hero auto-slide
  useEffect(() => {
    if (reduceMotion || heroPaused) return;
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % heroSlides.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reduceMotion, heroPaused]);

  /** Start crossfade when `current` advances (no-op on initial paint or duplicate runs). */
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

  /** Cached decode: start fade same frame when bitmap is already ready. */
  useLayoutEffect(() => {
    if (reduceMotion || !pendingHeroFadeRef.current) return;
    const el = heroOverlayImgRef.current;
    if (el?.complete && el.naturalHeight > 0) {
      pendingHeroFadeRef.current = false;
      beginHeroOverlayFade();
    }
  }, [overlayIdx, reduceMotion]);

  /** Decode path: start fade when overlay slide finishes loading. */
  const onHeroOverlayImgLoad = () => {
    if (!pendingHeroFadeRef.current || reduceMotion) return;
    pendingHeroFadeRef.current = false;
    beginHeroOverlayFade();
  };

  const onHeroOverlayImgError = () => {
    if (!pendingHeroFadeRef.current || reduceMotion) return;
    pendingHeroFadeRef.current = false;
    beginHeroOverlayFade();
  };

  /** After fade-in completes, promote overlay to base and hide overlay layer. */
  useEffect(() => {
    if (reduceMotion || !overlayVisible) return;
    const id = window.setTimeout(() => {
      setBaseIdx(overlayIdx);
      setOverlayVisible(false);
    }, HERO_CROSSFADE_MS);
    return () => window.clearTimeout(id);
  }, [overlayVisible, overlayIdx, reduceMotion]);

  /** Warm the next slide so auto-advance doesn’t wait on the network. */
  useEffect(() => {
    const next = (current + 1) % heroSlides.length;
    const url = heroSlides[next].image;
    const im = new Image();
    im.src = url;
  }, [current]);

  // scroll reveal refs
  const ctaReveal = useScrollReveal<HTMLDivElement>(0.2);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* ── Hero: dual-layer crossfade (two images max; rest preloaded via Image()) ── */}
      <section
        className="relative isolate overflow-hidden"
        aria-label="Featured experiences in Ethiopia"
      >
        <div className="absolute inset-0 bg-slate-900" aria-hidden />
        <div className="absolute inset-0 z-0">
          {reduceMotion ? (
            <img
              src={heroSlides[current].image}
              alt={heroSlides[current].title}
              className="h-full w-full object-cover object-[center_35%] lg:object-[26%_center]"
              loading="eager"
              decoding="async"
              sizes="100vw"
            />
          ) : (
            <>
              <img
                src={heroSlides[baseIdx].image}
                alt=""
                aria-hidden
                className="absolute inset-0 z-0 h-full w-full object-cover object-[center_35%] lg:object-[26%_center]"
                loading={baseIdx === 0 ? "eager" : "lazy"}
                decoding="async"
                sizes="100vw"
              />
              <img
                ref={heroOverlayImgRef}
                src={heroSlides[overlayIdx].image}
                alt=""
                aria-hidden
                className={cn(
                  "absolute inset-0 z-10 h-full w-full object-cover object-[center_35%] lg:object-[26%_center] ease-in-out motion-reduce:transition-none",
                  overlayVisible ? "opacity-100" : "opacity-0",
                )}
                style={{
                  transitionDuration: `${HERO_CROSSFADE_MS}ms`,
                  transitionProperty: "opacity",
                }}
                loading="lazy"
                decoding="async"
                sizes="100vw"
                onLoad={onHeroOverlayImgLoad}
                onError={onHeroOverlayImgError}
              />
            </>
          )}
        </div>

        {/* Dark scrim above photo stack so tint and hero copy stay aligned with the visible slide */}
        <div
          className="pointer-events-none absolute inset-0 z-[1] bg-black/55"
          aria-hidden
        />

        <div className="relative z-10 flex min-h-[100svh] w-full flex-col justify-center pt-[calc(var(--header-stack)+1rem)] pb-20 md:pb-24">
          <div className="container w-full">
            <div className="mx-auto max-w-2xl text-center text-white lg:mx-0 lg:max-w-3xl lg:text-left">
              <div
                className={cn(
                  "motion-reduce:transform-none motion-reduce:transition-none",
                  !reduceMotion &&
                    "transition-[opacity,transform] ease-out will-change-[opacity,transform]",
                  heroCopyVisible
                    ? "translate-y-0 opacity-100"
                    : "-translate-y-1 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100",
                )}
                style={
                  reduceMotion
                    ? undefined
                    : { transitionDuration: `${HERO_TEXT_TRANSITION_MS}ms` }
                }
              >
                <p className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/90 sm:text-xs">
                  <span className="h-px w-7 bg-accent" aria-hidden />
                  Ethiopia, through local eyes
                </p>
                <h1 className="mb-4 font-headline text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl md:mb-5 md:text-5xl lg:text-6xl xl:text-7xl">
                  {heroSlides[heroCopyIdx].title}
                </h1>
                <p className="mb-6 max-w-xl font-body text-sm leading-relaxed text-white/90 sm:mx-auto sm:text-base md:mb-8 md:text-lg lg:mx-0">
                  {heroSlides[heroCopyIdx].subtitle}
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center justify-center lg:justify-start">
                <Button
                  asChild
                  className="hero-cta-glow h-auto w-full gap-2 rounded-full border border-[#f8d992] bg-accent px-7 py-3.5 font-headline text-sm font-bold text-accent-foreground shadow-lg shadow-black/20 transition-[transform,box-shadow,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#fbbf24] hover:shadow-xl active:translate-y-0 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto sm:text-base md:px-9 md:py-4"
                >
                  <Link to="/experiences" className="group w-full sm:w-auto">
                    Find an experience{" "}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 md:h-5 md:w-5" />
                  </Link>
                </Button>
                {showBecomeHostCta && (
                  <Button
                    asChild
                    variant="ghost"
                    className="h-auto w-full rounded-full border border-white/55 bg-white/15 px-8 py-3.5 font-headline text-sm font-normal text-white shadow-sm shadow-black/20 backdrop-blur-md ring-1 ring-inset ring-white/25 transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-white/65 hover:bg-white/25 hover:text-white hover:ring-white/25 hover:shadow-lg active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto sm:text-base md:px-10 md:py-4"
                  >
                    <Link to="/become-host" className="w-full sm:w-auto">
                      Become a Host
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
        <div
          role="group"
          className="absolute bottom-5 right-5 z-20 flex items-center gap-2 rounded-full border border-white/20 bg-black/25 p-1.5 text-white shadow-lg backdrop-blur-md md:bottom-8 md:right-8"
          aria-label="Hero slideshow controls"
        >
          <button
            type="button"
            onClick={() =>
              setCurrent(
                (index) => (index - 1 + heroSlides.length) % heroSlides.length,
              )
            }
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Previous featured story"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div
            className="flex items-center gap-1.5 px-1"
            role="group"
            aria-label="Choose a featured story"
          >
            {heroSlides.map((slide, index) => (
              <button
                key={slide.title}
                type="button"
                onClick={() => setCurrent(index)}
                className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  current === index
                    ? "w-6 bg-accent"
                    : "w-1.5 bg-white/65 hover:bg-white"
                }`}
                aria-label={`Show ${slide.title}`}
                aria-pressed={current === index}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setCurrent((index) => (index + 1) % heroSlides.length)
            }
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Next featured story"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="mx-0.5 h-5 w-px bg-white/25" aria-hidden />
          <button
            type="button"
            onClick={() => setHeroPaused((paused) => !paused)}
            disabled={reduceMotion}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={
              reduceMotion
                ? "Automatic playback disabled by reduced motion setting"
                : heroPaused
                  ? "Play featured stories"
                  : "Pause featured stories"
            }
            aria-pressed={reduceMotion ? undefined : heroPaused}
          >
            {heroPaused || reduceMotion ? (
              <Play className="h-3.5 w-3.5" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </section>

      {/* ── What makes Endebeto different ── */}
      <section className="bg-white py-14 dark:bg-[#202623] md:py-20">
        <div className="container">
          <div className="mb-8 max-w-2xl md:mb-10">
            <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60 dark:text-accent">
              The Endebeto difference
            </p>
            <h2 className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-white sm:text-4xl">
              More than a place to visit
            </h2>
            <p className="mt-3 text-base leading-relaxed text-on-surface-variant dark:text-zinc-300 md:text-lg">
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

      {/* ── Explore Ethiopia with local hosts ── */}
      <section className="bg-[#f0f4f0] py-14 dark:bg-[#17231e] md:py-20">
        <div className="container">
          <div className="grid items-center gap-9 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <p className="mb-3 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/65 dark:text-accent">
                A closer way to explore
              </p>
              <h2 className="max-w-2xl font-headline text-3xl font-extrabold leading-tight text-primary dark:text-white sm:text-4xl md:text-5xl">
                Ethiopia is closer than you think.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-on-surface-variant dark:text-zinc-300 md:text-lg">
                Explore coffee ceremonies in Addis Ababa, the highlands, the Omo Valley, and beyond with people who call Ethiopia home.
              </p>
              <Link
                to="/experiences"
                className="mt-6 inline-flex w-fit rounded-full border border-primary/30 px-5 py-2.5 font-headline text-sm font-bold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white dark:border-white/20 dark:text-white dark:hover:border-accent dark:hover:bg-accent dark:hover:text-primary"
              >
                Explore Ethiopia
              </Link>
            </div>
            <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
              <EthiopiaExploreMap />
            </div>
          </div>
        </div>
      </section>

      {/* ── Traveler stories ── */}
      <section className="bg-[#f5f7f5] py-14 dark:bg-[#1c2420] md:py-20">
        <div className="container">
          <div className="mb-8 max-w-2xl md:mb-10">
            <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.18em] text-primary/60 dark:text-accent">
              Notes from the journey
            </p>
            <h2 className="font-headline text-3xl font-extrabold leading-tight text-primary dark:text-white sm:text-4xl">
              Stories worth bringing home
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {travelerStories.map((story) => (
              <article
                key={story.name}
                className="flex h-full flex-col rounded-2xl border border-outline-variant/25 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#252d29] md:p-7"
              >
                <blockquote className="flex-1 font-body text-base leading-relaxed text-on-surface-variant dark:text-zinc-200">
                  “{story.quote}”
                </blockquote>
                <div className="mt-6 border-t border-outline-variant/25 pt-4 dark:border-white/10">
                  <p className="font-headline text-sm font-bold text-primary dark:text-white">
                    {story.name}
                  </p>
                  <p className="mt-1 text-xs text-on-surface-variant dark:text-zinc-400">
                    {story.sub}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {showBecomeHostCta && (
        <section className="bg-[#f5f7f5] py-12 dark:bg-[#1c2420] md:py-16">
          <div className="container">
            <div
              ref={ctaReveal.ref}
              className={`grid overflow-hidden rounded-3xl bg-white shadow-sm reveal dark:bg-[#252d29] md:grid-cols-2 ${ctaReveal.isVisible ? "visible" : ""}`}
            >
              <div className="relative min-h-[250px] bg-primary md:min-h-[360px]">
                <img
                  src="/imgs/why-you-choose-us-2.jpg"
                  alt="Three cultural dancers celebrating together"
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="flex flex-col items-start justify-center p-7 sm:p-9 md:p-10 lg:p-12">
                <p className="mb-2 font-headline text-xs font-bold uppercase tracking-[0.16em] text-primary/60 dark:text-accent">
                  For local hosts
                </p>
                <h2 className="font-headline text-2xl font-extrabold leading-tight text-primary dark:text-white sm:text-3xl">
                  Bring your story to Endebeto
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-on-surface-variant dark:text-zinc-300 sm:text-base">
                  Share your heritage and welcome travelers into the places you know best.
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
