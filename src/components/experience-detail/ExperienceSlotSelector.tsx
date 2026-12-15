import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  Users,
} from "lucide-react";
import type { ExperienceSlot } from "@/services/slots.service";
import { formatSessionDate, formatSessionTime, sessionDateKey } from "@/lib/sessionTime";

interface ExperienceSlotSelectorProps {
  slots: ExperienceSlot[];
  selectedSlot: ExperienceSlot | null;
  onSelectSlot: (slot: ExperienceSlot) => void;
  defaultPrice: number;
  bookedSlotIds?: Set<string>;
  disabled?: boolean;
}

/** Calendar day of the session in Addis Ababa, so chips don't shift for visitors abroad. */
const getSlotDateKey = (isoString: string) => sessionDateKey(isoString);

/** Format an Addis "YYYY-MM-DD" key. Noon Addis time keeps the day stable in every zone. */
function formatDate(dateKey: string, options: Intl.DateTimeFormatOptions) {
  return formatSessionDate(`${dateKey}T12:00:00+03:00`, options);
}

export function ExperienceSlotSelector({
  slots,
  selectedSlot,
  onSelectSlot,
  defaultPrice,
  bookedSlotIds,
  disabled = false,
}: ExperienceSlotSelectorProps) {
  const validSlots = useMemo(
    () => slots.filter((slot) => slot.status === "open" || slot.status === "full"),
    [slots],
  );

  const slotsByDate = useMemo(() => {
    const grouped = new Map<string, ExperienceSlot[]>();
    validSlots.forEach((slot) => {
      const dateKey = getSlotDateKey(slot.startTime);
      const dateSlots = grouped.get(dateKey) ?? [];
      dateSlots.push(slot);
      grouped.set(dateKey, dateSlots);
    });
    return grouped;
  }, [validSlots]);

  const sortedDates = useMemo(
    () => Array.from(slotsByDate.keys()).sort(),
    [slotsByDate],
  );

  const [activeDate, setActiveDate] = useState(
    () => selectedSlot ? getSlotDateKey(selectedSlot.startTime) : sortedDates[0] ?? "",
  );

  React.useEffect(() => {
    if (selectedSlot) {
      const selectedDate = getSlotDateKey(selectedSlot.startTime);
      if (selectedDate !== activeDate) setActiveDate(selectedDate);
    } else if (!slotsByDate.has(activeDate) && sortedDates.length > 0) {
      setActiveDate(sortedDates[0]);
    }
  }, [activeDate, selectedSlot, slotsByDate, sortedDates]);

  const activeDateSlots = slotsByDate.get(activeDate) ?? [];
  if (validSlots.length === 0) return null;

  const activeSlots = activeDateSlots.filter(
    (slot) => slot.isBookable || bookedSlotIds?.has(String(slot._id)),
  );
  const firstDate = sortedDates[0];
  const lastDate = sortedDates[sortedDates.length - 1];
  const firstMonth = firstDate
    ? formatDate(firstDate, { month: "long", year: "numeric" })
    : "Upcoming dates";
  const lastMonth = lastDate
    ? formatDate(lastDate, { month: "long", year: "numeric" })
    : firstMonth;
  const dateRangeLabel = firstMonth === lastMonth ? firstMonth : `${firstMonth} – ${lastMonth}`;

  return (
    <section className="mb-5 space-y-4" aria-label="Choose a session">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary dark:bg-mint-400/10 dark:text-mint-400">
            <CalendarDays className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-headline text-sm font-bold leading-tight text-on-surface dark:text-night-100">
              Choose a session
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant dark:text-night-400">
              Pick a date, then a time
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-outline-variant/20 bg-surface-container-low/55 p-3 dark:border-night-800 dark:bg-night-800/35 sm:p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <h3 className="text-xs font-semibold text-on-surface dark:text-night-100" aria-live="polite">
            {dateRangeLabel}
          </h3>
          <span className="text-[11px] tabular-nums text-on-surface-variant dark:text-night-400">
            {sortedDates.length} {sortedDates.length === 1 ? "date" : "dates"}
          </span>
        </div>

        <div
          className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1.5 scrollbar-thin scrollbar-thumb-outline-variant/40"
          role="group"
          aria-label="Available dates"
        >
          {sortedDates.map((dateKey) => {
            const dateSlots = slotsByDate.get(dateKey) ?? [];
            const isSelectedDate = activeDate === dateKey;
            const availableSpots = dateSlots.reduce(
              (total, slot) => total + (slot.isBookable ? Math.max(0, slot.availableSpots) : 0),
              0,
            );
            const allFull = dateSlots.every(
              (slot) => slot.status === "full" || slot.availableSpots <= 0,
            );
            const hasBookedSession = dateSlots.some((slot) => bookedSlotIds?.has(String(slot._id)));
            const accessibleAvailability = availableSpots > 0
              ? `${availableSpots} ${availableSpots === 1 ? "spot" : "spots"} available`
              : hasBookedSession ? "you are booked"
                : allFull ? "Sold out" : "Unavailable";
            const selectedSlotForDate = dateSlots.find(
              (slot) => slot.isBookable && slot.availableSpots > 0 && !bookedSlotIds?.has(String(slot._id)),
            ) ?? dateSlots.find((slot) => bookedSlotIds?.has(String(slot._id)))
              ?? dateSlots.find((slot) => slot.isBookable && slot.availableSpots > 0);

            return (
              <button
                key={dateKey}
                type="button"
                disabled={disabled || !selectedSlotForDate}
                aria-pressed={isSelectedDate}
                aria-label={`${formatDate(dateKey, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}, ${accessibleAvailability}`}
                onClick={() => {
                  setActiveDate(dateKey);
                  if (selectedSlotForDate) onSelectSlot(selectedSlotForDate);
                }}
                className={`group flex min-h-[92px] w-[84px] shrink-0 snap-start flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-900 disabled:cursor-not-allowed ${
                  isSelectedDate
                    ? "border-primary bg-primary text-white shadow-sm dark:bg-mint-950/70 dark:text-mint-100"
                    : "border-outline-variant/25 bg-white text-on-surface hover:border-primary/50 hover:bg-primary/[0.03] dark:border-night-700 dark:bg-night-900 dark:text-night-100 dark:hover:border-mint-500/50"
                } ${!selectedSlotForDate ? "opacity-60" : ""}`}
              >
                <span className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
                  isSelectedDate ? "text-white/75 dark:text-mint-200/75" : "text-on-surface-variant dark:text-night-400"
                }`}>
                  {formatDate(dateKey, { weekday: "short" })}
                </span>
                <span className="flex items-baseline gap-1 leading-none">
                  <span className="font-headline text-[25px] font-extrabold tabular-nums tracking-tight">
                    {formatDate(dateKey, { day: "numeric" })}
                  </span>
                  <span className={`text-[11px] font-medium ${
                    isSelectedDate ? "text-white/80 dark:text-mint-200/80" : "text-on-surface-variant dark:text-night-400"
                  }`}>
                    {formatDate(dateKey, { month: "short" })}
                  </span>
                </span>
                <span className={`text-[10px] font-semibold ${
                  isSelectedDate ? "text-white/85 dark:text-mint-200" : availableSpots > 0 ? "text-primary dark:text-mint-400" : "text-on-surface-variant dark:text-night-500"
                }`}>
                  {availableSpots > 0
                    ? `${availableSpots} ${availableSpots === 1 ? "spot" : "spots"}`
                    : hasBookedSession ? "Booked"
                      : allFull ? "Sold out" : "Unavailable"}
                </span>
              </button>
            );
          })}
        </div>
        {sortedDates.length > 4 && (
          <p className="mt-1 text-right text-[10px] text-on-surface-variant dark:text-night-500">
            Swipe to see all dates
          </p>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-xs font-semibold text-on-surface dark:text-night-100">
            <Clock3 className="h-4 w-4 text-primary dark:text-mint-400" aria-hidden="true" />
            {activeDate ? formatDate(activeDate, { weekday: "short", month: "short", day: "numeric" }) : "Session times"}
          </h3>
          <span className="text-[11px] text-on-surface-variant dark:text-night-400">
            {activeSlots.length} {activeSlots.length === 1 ? "time" : "times"} available
          </span>
        </div>

        {activeSlots.length > 0 ? (
          <div className="grid grid-cols-1 gap-2">
            {activeSlots.map((slot) => {
              const isChosen = selectedSlot?._id === slot._id;
              const isBookedByMe = bookedSlotIds?.has(String(slot._id));
              const isFull = slot.availableSpots <= 0 || slot.status === "full";
              const endTime = formatSessionTime(slot.endTime);
              const startTime = formatSessionTime(slot.startTime, { withZone: !endTime });

              return (
                <button
                  key={slot._id}
                  type="button"
                  disabled={disabled || (!slot.isBookable && !isBookedByMe)}
                  aria-pressed={isChosen}
                  onClick={() => onSelectSlot(slot)}
                  className={`relative min-h-[76px] rounded-xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-900 disabled:cursor-not-allowed disabled:opacity-55 ${
                    isChosen
                      ? "border-primary bg-primary/[0.045] shadow-sm ring-1 ring-primary/35 dark:bg-mint-950/35 dark:ring-mint-500/40"
                      : "border-outline-variant/25 bg-white hover:border-primary/40 hover:bg-surface-container-low/50 dark:border-night-700 dark:bg-night-900 dark:hover:border-mint-500/45"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block text-sm font-bold leading-snug text-on-surface dark:text-night-100">
                        {startTime}{endTime ? ` – ${endTime}` : ""}
                      </span>
                      <span className={`mt-1 inline-flex items-center gap-1.5 text-xs font-medium ${
                        isFull
                          ? "text-on-surface-variant dark:text-night-400"
                          : slot.availableSpots <= 2
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-on-surface-variant dark:text-night-400"
                      }`}>
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {isFull ? "Sold out" : `${slot.availableSpots} ${slot.availableSpots === 1 ? "spot" : "spots"} left`}
                      </span>
                    </span>
                    {isBookedByMe ? (
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:bg-mint-950/70 dark:text-mint-300">
                        Booked
                      </span>
                    ) : isChosen ? (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white dark:bg-mint-500 dark:text-night-950">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ) : null}
                  </span>

                  {slot.price != null && Number(slot.price) > 0 && Number(slot.price) !== defaultPrice && (
                    <span className="mt-1.5 block text-[11px] font-semibold text-primary dark:text-mint-400">
                      {Number(slot.price).toLocaleString()} ETB per guest
                    </span>
                  )}
                  {slot.note && (
                    <span className="mt-1 block line-clamp-1 text-[11px] text-on-surface-variant dark:text-night-400">
                      {slot.note}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-outline-variant/20 bg-surface-container-low/55 px-3 py-3 text-xs text-on-surface-variant dark:border-night-800 dark:bg-night-800/35 dark:text-night-400">
            No times are available for this date. Choose another date to see open sessions.
          </p>
        )}
      </div>
    </section>
  );
}
