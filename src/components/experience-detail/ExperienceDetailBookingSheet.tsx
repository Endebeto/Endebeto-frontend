import { useId } from "react";
import { Loader2, Users, X } from "lucide-react";
import { ExperienceSlotSelector } from "@/components/experience-detail/ExperienceSlotSelector";
import type { ExperienceDetailVM } from "@/hooks/useExperienceDetail";
import { CancellationNotice } from "@/components/experience-detail/CancellationNotice";
import { useModalA11y } from "@/hooks/useModalA11y";

export function ExperienceDetailBookingSheet({ vm }: { vm: ExperienceDetailVM }) {
  const {
    exp,
    checkoutLoading,
    guests,
    setGuests,
    hasUpcomingBookingHere,
    maxBookable,
    occurrenceDate,
    occurrenceTime,
    setShowBookingModal,
    startCheckout,
    slots,
    selectedSlot,
    setSelectedSlot,
    bookedSlotIds,
    effectivePrice,
    totalGuestPrice,
  } = vm;

  // U-H5: dialog semantics, focus trap and Escape (not while checkout is starting).
  const titleId = useId();
  const closeSheet = () => setShowBookingModal(false);
  const dialogRef = useModalA11y<HTMLDivElement>({
    onClose: closeSheet,
    closeDisabled: checkoutLoading,
  });

  return (
    <div className="lg:hidden fixed inset-0 z-[60] flex items-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-sm border-0 cursor-default"
        aria-label="Close booking sheet"
        tabIndex={-1}
        onClick={closeSheet}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-night-900 outline-none"
      >
        <h2 id={titleId} className="sr-only">
          Book {exp.title}
        </h2>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-3 scrollbar-hide">
        <div className="w-10 h-1 bg-outline-variant/40 rounded-full mx-auto mb-5" />
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-xs text-on-surface-variant">Price per guest</p>
            <p className="font-headline font-extrabold text-2xl text-primary">
              {effectivePrice.toLocaleString()} ETB
            </p>
          </div>
          <button
            type="button"
            onClick={closeSheet}
            aria-label="Close booking sheet"
            className="p-1.5 rounded-full hover:bg-surface-container"
          >
            <X className="h-4 w-4 text-on-surface-variant" aria-hidden="true" />
          </button>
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
        <div className="flex items-center justify-between mb-4 px-1">
          <span className="text-xs font-bold text-on-surface-variant">Guests</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={hasUpcomingBookingHere || maxBookable === 0 || guests <= 1}
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              aria-label="Remove a guest"
              className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center text-primary font-bold hover:bg-primary hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              −
            </button>
            <span className="font-headline font-bold w-4 text-center text-sm" aria-live="polite">
              {guests}
            </span>
            <button
              type="button"
              disabled={
                hasUpcomingBookingHere || maxBookable === 0 || guests >= maxBookable
              }
              onClick={() => setGuests((g) => Math.min(maxBookable, g + 1))}
              aria-label="Add a guest"
              className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center text-primary font-bold hover:bg-primary hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              +
            </button>
          </div>
        </div>
        {maxBookable === 0 && (
          <p className="mb-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
            No spots left for this date.
          </p>
        )}
        <div className="mb-4 pt-3 border-t border-outline-variant/20 space-y-2 text-xs">
          <div className="flex justify-between text-on-surface-variant">
            <span>
              {effectivePrice.toLocaleString()} ETB × {guests}
            </span>
            <span>{totalGuestPrice.toLocaleString()} ETB</span>
          </div>
          <div className="flex justify-between font-headline font-bold text-primary text-sm pt-1.5 border-t border-outline-variant/20">
            <span>Total</span>
            <span>{totalGuestPrice.toLocaleString()} ETB</span>
          </div>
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
                ? "Select a different date or time slot above to book another session."
                : "Check My Bookings for details."}
            </p>
          </div>
        )}
        <CancellationNotice
          policy={exp.cancellationPolicy}
          sessionStart={selectedSlot?.startTime ?? exp.nextOccurrenceAt}
        />
        </div>
        <div className="shrink-0 border-t border-outline-variant/20 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-8px_20px_rgba(0,0,0,0.06)] dark:border-night-800 dark:bg-night-900">
          <button
            type="button"
            disabled={checkoutLoading || hasUpcomingBookingHere || maxBookable === 0}
            onClick={() => void startCheckout()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-headline text-sm font-bold text-white shadow-md transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-night-900"
          >
            {checkoutLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {hasUpcomingBookingHere ? "Booked for this date" : "Pay with Chapa"}
          </button>
          <p className="mt-2 text-center text-[10px] text-on-surface-variant dark:text-night-400">
            Opens secure checkout. After payment you’ll land on My Bookings to
            confirm your booking.
          </p>
        </div>
      </div>
    </div>
  );
}
