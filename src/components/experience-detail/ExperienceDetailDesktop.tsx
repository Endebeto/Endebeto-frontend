import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Globe,
  Images,
  Link2,
  Loader2,
  MapPin,
  Share2,
  Star,
  Users,
} from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { ContactHostButton } from "@/components/experience/ContactHostButton";
import { ReviewCard } from "@/components/experience/ExperienceReviewCard";
import { ExperienceDescriptionMarkdown } from "@/components/ExperienceDescriptionMarkdown";
import { UnbookedMapPlaceholder } from "@/components/experience-detail/UnbookedMapPlaceholder";
import { REVIEWS_PER_PAGE } from "@/components/experience-detail/experienceDetailUtils";
import { UserAvatar } from "@/components/UserAvatar";
import { ExperienceSlotSelector } from "@/components/experience-detail/ExperienceSlotSelector";
import { HostNoteCallout } from "@/components/experience-detail/HostNoteCallout";
import type { ExperienceDetailVM } from "@/hooks/useExperienceDetail";
import { CancellationNotice } from "@/components/experience-detail/CancellationNotice";

export function ExperienceDetailDesktop({ vm }: { vm: ExperienceDetailVM }) {
  const {
    id,
    navigate,
    isAuthenticated,
    exp,
    checkoutLoading,
    guests,
    setGuests,
    maxBookable,
    hasUpcomingBookingHere,
    startCheckout,
    setLightboxIndex,
    allGalleryImages,
    galleryPreviewSlots,
    mapsSearchHref,
    unbookedApproxMapImageUrl,
    desktopMapMountRef,
    loadMapEmbeds,
    handleCopyPublicLink,
    handleShareExperience,
    reviews,
    reviewsFetching,
    setReviewPage,
    totalReviews,
    hasMore,
    occurrenceDate,
    occurrenceTime,
    slots,
    selectedSlot,
    setSelectedSlot,
    bookedSlotIds,
    maxGuestsDisplay,
    effectivePrice,
    totalGuestPrice,
  } = vm;

  return (
    <div className="hidden lg:block">
      <Navbar />

      <section
        className="max-w-7xl mx-auto px-4 pb-5"
        style={{ paddingTop: "calc(var(--header-stack, 52px) + 1.5rem)" }}
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            {exp.ratingsAverage >= 4.9 && (
              <span className="mb-2 inline-flex rounded-full bg-tertiary-fixed px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-on-tertiary-fixed">
                Top Rated
              </span>
            )}
            <h1 className="font-headline text-3xl font-extrabold leading-tight text-on-surface dark:text-night-100 xl:text-4xl">
              {exp.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant dark:text-night-400">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary dark:text-mint-400" />
                {exp.location}
              </span>
              {exp.ratingsAverage !== null && (
                <span className="flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <strong className="text-on-surface dark:text-night-100">
                    {exp.ratingsAverage.toFixed(1)}
                  </strong>
                  <span>({exp.ratingsQuantity} reviews)</span>
                </span>
              )}
            </div>
          </div>
          {allGalleryImages.length > 0 && (
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-outline-variant/30 bg-white px-4 py-2.5 font-headline text-sm font-bold text-primary shadow-sm transition-colors hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 dark:border-night-700 dark:bg-night-900 dark:text-mint-400 dark:hover:bg-night-800"
              aria-label={`View all ${allGalleryImages.length} photos`}
            >
              <Images className="h-4 w-4" />
              <span>View all photos</span>
              <span className="tabular-nums text-primary/60 dark:text-mint-400/70">
                {allGalleryImages.length}
              </span>
            </button>
          )}
        </div>

        <div className="flex h-[min(44vh,400px)] snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden rounded-3xl pb-1 scrollbar-hide">
          {galleryPreviewSlots.map(({ imageIndex, src }) => (
            <button
              key={`${src}-${imageIndex}`}
              type="button"
              onClick={() => setLightboxIndex(imageIndex)}
              className="group h-full w-fit shrink-0 snap-start overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface-container shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:border-night-800 dark:bg-night-900"
              aria-label={`View photo ${imageIndex + 1} of ${allGalleryImages.length}`}
            >
              <img
                src={src}
                alt=""
                className="block h-full w-auto max-w-[55vw] object-contain"
                loading={imageIndex === 0 ? "eager" : "lazy"}
              />
            </button>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-3 gap-10">
        <div className="col-span-2 space-y-8">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyPublicLink()}
              className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/20 bg-surface-container-low px-4 py-2 text-xs font-bold text-primary hover:bg-surface-container transition-colors"
            >
              <Link2 className="h-4 w-4" /> Copy link
            </button>
            <button
              type="button"
              onClick={() => void handleShareExperience()}
              className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/20 bg-surface-container-low px-4 py-2 text-xs font-bold text-primary hover:bg-surface-container transition-colors"
            >
              <Share2 className="h-4 w-4" /> Share
            </button>
            <p className="text-[11px] text-on-surface-variant max-w-md">
              Only share the public experience link.
            </p>
          </div>

          <HostNoteCallout
            experienceId={String(exp._id || exp.id || id || "")}
            announcement={exp.latestAnnouncement}
          />

          <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl">
            <div className="flex items-center gap-3">
              <UserAvatar
                name={exp.host?.name}
                photo={exp.host?.photo}
                className="w-10 h-10 rounded-full bg-secondary-container shrink-0"
                initialsClassName="text-on-secondary-container text-sm"
              />
              <div>
                <p className="text-on-surface-variant text-xs">Hosted by</p>
                <p className="font-headline font-bold text-primary">{exp.host?.name}</p>
              </div>
            </div>
            <ContactHostButton
              experienceId={exp._id}
              host={exp.host}
              experienceTitle={exp.title}
              booked={hasUpcomingBookingHere}
            />
          </div>

          {exp.host?.hostStory?.trim() && (
            <div className="rounded-xl bg-surface-container-low p-5 border border-outline-variant/15">
              <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                From the host
              </p>
              <p className="text-sm text-on-surface-variant leading-relaxed italic">
                &ldquo;{exp.host.hostStory.trim()}&rdquo;
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Clock, label: "Duration", value: exp.duration, subtext: undefined },
              {
                icon: Users,
                label: "Max Guests",
                value: maxGuestsDisplay,
                subtext: slots.length > 0 ? (selectedSlot ? "For selected session" : "Varies by session") : undefined,
              },
              { icon: Globe, label: "Languages", value: "English, Amharic", subtext: undefined },
            ].map(({ icon: Icon, label, value, subtext }) => (
              <div
                key={label}
                className="bg-white dark:bg-night-900 p-4 rounded-xl shadow-sm transition-all"
              >
                <Icon className="h-4 w-4 text-primary mb-1.5" />
                <p className="text-xs text-on-surface-variant">{label}</p>
                <p className="font-headline font-bold text-sm mt-0.5">{value}</p>
                {subtext && (
                  <p className="text-[10px] text-primary/80 dark:text-mint-400 font-medium mt-0.5">
                    {subtext}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div>
            <h2 className="font-headline font-extrabold text-lg text-primary mb-3">
              About this Experience
            </h2>
            <div className="space-y-3 text-on-surface-variant text-sm leading-relaxed">
              <ExperienceDescriptionMarkdown markdown={exp.description} />
              {exp.summary && exp.summary !== exp.description && (
                <p className="text-xs italic opacity-80">{exp.summary}</p>
              )}
            </div>
          </div>

          <div className="pt-6 border-t border-outline-variant/20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline font-extrabold text-lg text-primary flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Where you&apos;ll meet
              </h2>
              {hasUpcomingBookingHere && (
                <a
                  href={
                    exp.latitude && exp.longitude
                      ? `https://www.google.com/maps/dir/?api=1&destination=${exp.latitude},${exp.longitude}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(exp.location)}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <MapPin className="h-3.5 w-3.5 text-primary" />
              </div>
              <div>
                <p className="font-headline font-bold text-sm text-on-surface">
                  {hasUpcomingBookingHere
                    ? exp.address || exp.location
                    : exp.location}
                </p>
                {hasUpcomingBookingHere ? (
                  <p className="text-xs text-primary dark:text-mint-400 font-medium">
                    You&apos;re booked — exact meetup point unlocked
                  </p>
                ) : (
                  <p className="text-xs text-on-surface-variant">
                    Exact meetup point shared after booking
                  </p>
                )}
              </div>
            </div>
            <div className="relative w-full h-64 rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm bg-surface-container">
              {hasUpcomingBookingHere ? (
                <div ref={desktopMapMountRef} className="relative h-full w-full">
                  {loadMapEmbeds ? (
                    <>
                      <iframe
                        title={`Meetup point for ${exp.title}`}
                        className="h-full w-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        src={
                          exp.latitude && exp.longitude
                            ? `https://maps.google.com/maps?q=${exp.latitude},${exp.longitude}&output=embed&z=17`
                            : `https://maps.google.com/maps?q=${encodeURIComponent(exp.location)}&output=embed&z=15`
                        }
                      />
                      <a
                        href={
                          exp.latitude && exp.longitude
                            ? `https://www.google.com/maps/dir/?api=1&destination=${exp.latitude},${exp.longitude}`
                            : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(exp.location)}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg border border-outline-variant/20 bg-white px-3 py-1.5 text-xs font-bold text-primary shadow-md dark:bg-night-800"
                      >
                        <MapPin className="h-3 w-3" /> Get Directions
                      </a>
                    </>
                  ) : (
                    <div className="flex h-64 w-full items-center justify-center bg-surface-container">
                      <MapPin className="h-10 w-10 text-outline-variant/45" aria-hidden />
                    </div>
                  )}
                </div>
              ) : (
                <UnbookedMapPlaceholder mapImageUrl={unbookedApproxMapImageUrl}>
                  <div className="max-w-xs rounded-2xl border border-outline-variant/20 bg-white px-6 py-5 text-center shadow-xl dark:bg-night-900">
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <p className="mb-1 font-headline text-sm font-bold text-on-surface dark:text-night-100">
                      Exact meetup point shared after booking
                    </p>
                    <p className="text-[11px] text-on-surface-variant dark:text-night-400">
                      The precise pin drops as soon as your booking is confirmed.
                    </p>
                    <a
                      href={mapsSearchHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      Open approximate area in Google Maps{" "}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </UnbookedMapPlaceholder>
              )}
            </div>
          </div>

          <div className="pt-6 border-t border-outline-variant/20">
            <div className="flex items-center gap-3 mb-5">
              <h2 className="font-headline font-extrabold text-lg text-primary">
                Guest Reviews
              </h2>
              {exp.ratingsAverage !== null && (
                <span className="flex items-center gap-1 text-sm text-on-surface-variant">
                  <Star className="h-3.5 w-3.5 fill-current text-on-tertiary-container" />
                  <strong className="text-foreground">
                    {exp.ratingsAverage.toFixed(1)}
                  </strong>{" "}
                  · {exp.ratingsQuantity} reviews
                </span>
              )}
            </div>
            <div className="space-y-4">
              {reviews.length > 0 ? (
                reviews.map((r, i) => (
                  <ReviewCard key={r._id} review={r} index={i} />
                ))
              ) : (
                !reviewsFetching && (
                  <p className="text-sm text-on-surface-variant">
                    No reviews yet. Be the first to book!
                  </p>
                )
              )}
              {reviewsFetching && (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              )}
            </div>
            {!reviewsFetching && (reviews.length > REVIEWS_PER_PAGE || hasMore) && (
              <div className="mt-5 flex items-center gap-6">
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setReviewPage((p) => p + 1)}
                    className="text-sm font-bold text-primary flex items-center gap-1.5 hover:translate-x-1 transition-transform"
                  >
                    Show more ({reviews.length} of {totalReviews})
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {reviews.length > REVIEWS_PER_PAGE && (
                  <button
                    type="button"
                    onClick={() => setReviewPage(1)}
                    className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors"
                  >
                    Show less
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-1">
          <div className="sticky top-16 flex max-h-[calc(100vh_-_5rem)] flex-col overflow-hidden overscroll-contain rounded-2xl border border-outline-variant/10 bg-white shadow-xl shadow-primary/5 dark:bg-night-900">
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-3 scrollbar-hide">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-xs text-on-surface-variant">Price per guest</p>
                <p className="font-headline font-extrabold text-2xl text-primary">
                  {effectivePrice.toLocaleString()} ETB
                </p>
              </div>
              {exp.ratingsAverage >= 4.9 && (
                <span className="bg-secondary-container text-on-secondary-container text-[10px] font-bold uppercase tracking-tight px-2.5 py-1 rounded-lg">
                  Rare Find
                </span>
              )}
            </div>

            {slots.length > 0 ? (
              <ExperienceSlotSelector
                slots={slots}
                selectedSlot={selectedSlot}
                onSelectSlot={setSelectedSlot}
                defaultPrice={exp.price}
                bookedSlotIds={bookedSlotIds}
              />
            ) : occurrenceDate ? (
              <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/20 mb-3">
                <p className="text-[10px] font-bold text-primary/60 uppercase tracking-widest mb-1">
                  Next Occurrence
                </p>
                <p className="font-headline font-bold text-sm">{occurrenceDate}</p>
                {occurrenceTime && (
                  <p className="text-xs text-on-surface-variant">{occurrenceTime}</p>
                )}
              </div>
            ) : null}

            <div className="mb-4 flex items-center gap-2 rounded-xl border border-outline-variant/20 bg-surface-container-low/60 px-3 py-2.5 text-xs text-on-surface-variant dark:border-night-800 dark:bg-night-800/40 dark:text-night-300">
              <Users className="h-4 w-4 shrink-0 text-primary dark:text-mint-400" />
              {selectedSlot ? (
                maxBookable > 0 ? (
                  <span><strong className="font-bold text-on-surface dark:text-night-100">{maxBookable} {maxBookable === 1 ? "spot" : "spots"}</strong> left for this session</span>
                ) : (
                  <span>This session is full</span>
                )
              ) : slots.length > 0 ? (
                <span>Choose a date to see session availability</span>
              ) : (
                <span>Available for up to {maxBookable} {maxBookable === 1 ? "guest" : "guests"}</span>
              )}
            </div>
            {hasUpcomingBookingHere && (
              <div className="mb-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-950 dark:text-amber-100">
                <p className="font-headline font-bold">
                  {slots.length > 0
                    ? "You are already booked for this session."
                    : "You already have an upcoming booking for this experience."}
                </p>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                  {slots.length > 0
                    ? "Choose a different date or time slot above to book another session."
                    : "Check My Bookings for details."}
                </p>
                <Link
                  to="/my-bookings"
                  className="inline-block mt-1.5 font-bold text-primary dark:text-mint-400 hover:underline"
                >
                  View My Bookings →
                </Link>
              </div>
            )}
            <div className="flex items-center justify-between mb-4 px-1">
              <span className="text-xs font-bold text-on-surface-variant">Guests</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={hasUpcomingBookingHere || maxBookable === 0 || guests <= 1}
                  onClick={() => setGuests((g) => Math.max(1, g - 1))}
                  className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center text-primary font-bold hover:bg-primary hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  −
                </button>
                <span className="font-headline font-bold w-4 text-center text-sm">
                  {guests}
                </span>
                <button
                  type="button"
                  disabled={
                    hasUpcomingBookingHere || maxBookable === 0 || guests >= maxBookable
                  }
                  onClick={() => setGuests((g) => Math.min(maxBookable, g + 1))}
                  className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center text-primary font-bold hover:bg-primary hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  +
                </button>
              </div>
            </div>
            {maxBookable === 0 && (
              <p className="mb-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
                No spots left for the next date.
              </p>
            )}
            <CancellationNotice
              policy={exp.cancellationPolicy}
              sessionStart={selectedSlot?.startTime ?? exp.nextOccurrenceAt}
            />
            </div>
            <div className="shrink-0 border-t border-outline-variant/20 bg-white px-5 pb-4 pt-3 dark:border-night-800 dark:bg-night-900">
              <div className="mb-3 flex items-center justify-between gap-3 text-xs">
                <span className="text-on-surface-variant">
                  {effectivePrice.toLocaleString()} ETB × {guests} guest
                  {guests > 1 ? "s" : ""}
                </span>
                <span className="font-headline font-bold text-on-surface dark:text-night-100">
                  {totalGuestPrice.toLocaleString()} ETB
                </span>
              </div>
            <button
              type="button"
              disabled={checkoutLoading || exp.paused || hasUpcomingBookingHere || maxBookable === 0}
              onClick={() => {
                if (!isAuthenticated) {
                  navigate("/login", { state: { from: `/experiences/${id}` } });
                  return;
                }
                void startCheckout();
              }}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-headline text-sm font-bold text-white shadow-md shadow-primary/20 transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-night-900"
            >
              {checkoutLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {exp.paused ? "Not taking bookings" : !isAuthenticated
                ? "Sign in to Book"
                : hasUpcomingBookingHere
                  ? "Booked for this date"
                  : "Book Now — Pay with Chapa"}
            </button>
            <p className="mt-2 text-center text-[10px] text-on-surface-variant dark:text-night-400">
              {exp.paused
                ? "This experience isn't taking bookings right now."
                : !isAuthenticated
                ? "Sign in to book and pay."
                : hasUpcomingBookingHere
                  ? slots.length > 0
                    ? "You already have a booking for this session. Choose another session above to book again."
                    : "You can’t book the same experience again until this booking is no longer upcoming."
                  : "You’ll go to Chapa’s secure page to complete payment. After paying, you’ll return to My Bookings."}
            </p>
              <div className="mt-2 flex items-center justify-between border-t border-outline-variant/15 pt-2 text-sm font-bold text-primary dark:text-mint-400">
                <span>Total</span>
                <span>{totalGuestPrice.toLocaleString()} ETB</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
