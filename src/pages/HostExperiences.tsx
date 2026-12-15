import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { hostQueryKeys } from "@/lib/hostQueryKeys";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import {
  Plus,
  MapPin,
  Users,
  Timer,
  Star,
  MoreVertical,
  CheckCircle2,
  Clock,
  XCircle,
  Pencil,
  Calendar,
  Ban,
  Eye,
  Search,
  SlidersHorizontal,
  Loader2,
  RefreshCw,
  AlertCircle,
  MegaphoneOff,
  Trash2,
  CalendarDays,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  experiencesService,
  type Experience,
} from "@/services/experiences.service";
import { HostScheduleManagerModal } from "@/components/host-schedule/HostScheduleManagerModal";
import { myExperiencesQuery } from "@/lib/hostExperiencesQuery";
import {
  formatSessionDateTime,
  sessionInputToISO,
  toSessionDateTimeInput,
  SESSION_TIME_ZONE_LABEL,
} from "@/lib/sessionTime";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

/* ─── helpers ────────────────────────────────────────── */
const isExpired = (exp: Experience) => {
  if (!exp.nextOccurrenceAt) return true;
  return new Date(exp.nextOccurrenceAt) < new Date();
};

/** Session date and time in Addis Ababa, e.g. "Sat, 14 Dec 2026 · 09:00 EAT". */
const fmtDate = (iso?: string) => (iso ? formatSessionDateTime(iso) : "No date set");

const NO_EXPERIENCES: Experience[] = [];
const DAY_MS = 24 * 60 * 60 * 1000;

/* ─── types ──────────────────────────────────────────── */
/** Host tabs: Live = approved with a future run; Expired = approved but past/unset run */
type TabFilter = "all" | "approved" | "expired" | "pending" | "rejected";

/** Mount modals here (see index.html `#modal-root`) so they sit above #root, cards, and host chrome. */
function getHostModalContainer(): Element {
  return document.getElementById("modal-root") ?? document.body;
}

/* ─── status config ──────────────────────────────────── */
const statusCfg: Record<
  string,
  { label: string; icon: React.ElementType; cls: string }
> = {
  approved: {
    label: "Live",
    icon: CheckCircle2,
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-mint-900/30 dark:text-mint-400 dark:border-mint-800",
  },
  pending: {
    label: "Pending",
    icon: Clock,
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    cls: "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  },
};

/* ─── reschedule modal ───────────────────────────────── */
function RescheduleModal({
  exp,
  onClose,
}: {
  exp: Experience;
  onClose: () => void;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, true);
  const queryClient = useQueryClient();
  const [date, setDate] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // U-H2: the picker shows and reads Addis Ababa wall time, not the browser's zone.
  const minDateTime = toSessionDateTimeInput(Date.now() + DAY_MS);

  const submitReschedule = () => {
    if (!date) return;
    const pickedIso = sessionInputToISO(date);
    if (!pickedIso) {
      toast.error("Please pick a valid date and time.");
      return;
    }
    if (new Date(pickedIso).getTime() < Date.now() + DAY_MS) {
      toast.error("New date must be at least 1 day from now.");
      return;
    }
    mutation.mutate(pickedIso);
  };

  const mutation = useMutation({
    mutationFn: (iso: string) =>
      experiencesService.updateNextOccurrence(exp._id ?? exp.id, iso),
    onSuccess: async () => {
      toast.success("Experience rescheduled successfully.");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: hostQueryKeys.experiences.all(),
        }),
        queryClient.invalidateQueries({ queryKey: hostQueryKeys.dashboard() }),
      ]);
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(getFriendlyErrorMessage(err, "Failed to reschedule."));
    },
  });

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto overflow-x-hidden bg-black/55 p-4 backdrop-blur-sm isolate [pointer-events:auto]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-modal-title"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-10 my-auto w-full max-w-sm rounded-2xl border border-outline-variant/15 bg-white p-6 shadow-2xl dark:border-night-700 dark:bg-night-900 max-h-[min(90vh,560px)] overflow-y-auto outline-none"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-mint-400/15 flex items-center justify-center shrink-0">
            <RefreshCw className="h-5 w-5 text-primary dark:text-mint-400" />
          </div>
          <div className="min-w-0">
            <h3
              id="reschedule-modal-title"
              className="font-headline font-bold text-on-surface dark:text-night-100"
            >
              Reschedule Experience
            </h3>
            <p className="text-xs text-on-surface-variant dark:text-night-400 mt-0.5 line-clamp-2 break-words">
              {exp.title}
            </p>
          </div>
        </div>

        <label
          htmlFor="reschedule-modal-date"
          className="block text-xs font-bold text-on-surface dark:text-night-100 mb-2"
        >
          New Date &amp; Time{" "}
          <span className="font-normal text-on-surface-variant dark:text-night-400">
            (Addis Ababa time, {SESSION_TIME_ZONE_LABEL})
          </span>
        </label>
        <input
          id="reschedule-modal-date"
          type="datetime-local"
          min={minDateTime}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full bg-white dark:bg-night-800 border border-outline-variant/40 dark:border-night-600 rounded-xl px-4 py-3 text-sm text-on-surface dark:text-night-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all mb-5"
        />

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-outline-variant/30 dark:border-night-600 text-sm font-semibold text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!date || mutation.isPending}
            onClick={submitReschedule}
            className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Reschedule
          </button>
        </div>
      </div>
    </div>,
    getHostModalContainer(),
  );
}

/* ─── action menu ────────────────────────────────────── */
function ActionMenu({
  exp,
  onReschedule,
  onManageSchedule,
  onStop,
  onResume,
  onDelete,
  hostListingLocked,
  hasUpcomingBookings,
}: {
  exp: Experience;
  onReschedule: (exp: Experience) => void;
  onManageSchedule: (exp: Experience) => void;
  onStop: (exp: Experience) => void;
  onResume: (exp: Experience) => void;
  onDelete: (exp: Experience) => void;
  hostListingLocked: boolean;
  hasUpcomingBookings: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = exp._id ?? exp.id;
  const expired = isExpired(exp);
  const isPubliclyVisible =
    exp.status === "approved" && !exp.suspended && !expired;
  // Stop is only meaningful for approved listings that are currently scheduled (live).
  const canStop =
    exp.status === "approved" && !!exp.nextOccurrenceAt && !expired && !exp.paused;
  const scheduleLocked = hostListingLocked || hasUpcomingBookings;
  const scheduleLockTitle = hasUpcomingBookings
    ? "You can’t change the next date while guests have upcoming bookings for this run."
    : "Scheduling changes are disabled for your account.";
  const stopLocked = hostListingLocked || hasUpcomingBookings;
  const stopLockTitle = hasUpcomingBookings
    ? "You can’t stop while guests have upcoming bookings. Let them complete or cancel first."
    : hostListingLocked
      ? "Stopping is temporarily disabled for your account."
      : undefined;

  // Deletion is strictly allowed ONLY if the experience is expired or stopped (or rejected)
  const isExpiredOrStopped =
    expired || !exp.nextOccurrenceAt || exp.status === "rejected";
  const deleteLocked = hostListingLocked || hasUpcomingBookings;
  const deleteLockTitle = hasUpcomingBookings
    ? "You can’t delete while guests have upcoming bookings."
    : hostListingLocked
      ? "Deletion is temporarily disabled for your account."
      : undefined;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Listing actions — edit, view listing, reschedule, stop"
        title="Listing actions"
        className={cn(
          "flex items-center justify-center rounded-full min-h-[2.75rem] min-w-[2.75rem] p-2",
          /* Light frosted chip in both themes — reads reliably on varied cover photos */
          "bg-white/95 dark:bg-white/[0.94] backdrop-blur-md backdrop-saturate-150",
          "text-zinc-900 dark:text-night-950",
          "shadow-[0_2px_14px_rgba(0,0,0,0.18)] dark:shadow-[0_3px_24px_rgba(0,0,0,0.72),0_1px_0_rgba(255,255,255,0.35)_inset]",
          "ring-2 ring-black/[0.14] dark:ring-black/25",
          "hover:bg-white hover:text-zinc-950 hover:ring-black/22 dark:hover:bg-white dark:hover:text-night-950 dark:hover:ring-black/30 dark:hover:shadow-[0_4px_28px_rgba(0,0,0,0.78)]",
          "transition-all duration-200 group-hover:scale-[1.06]",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white/95 dark:focus-visible:ring-offset-white",
          open &&
            "ring-2 ring-primary ring-offset-2 ring-offset-white dark:ring-offset-white bg-white dark:bg-white scale-[1.02] shadow-[0_2px_18px_rgba(0,0,0,0.22)] dark:shadow-[0_4px_26px_rgba(0,0,0,0.65)]",
        )}
      >
        <MoreVertical
          className="h-6 w-6 shrink-0"
          strokeWidth={2.75}
          aria-hidden
        />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            role="menu"
            aria-orientation="vertical"
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-52 min-w-[13.5rem] bg-white dark:bg-night-800 rounded-xl shadow-xl border border-outline-variant/20 dark:border-night-700 overflow-hidden py-1"
          >
            {isPubliclyVisible && (
              <Link
                to={`/experiences/${id}`}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-700 transition-colors"
              >
                <Eye className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" />
                <span>View Listing</span>
              </Link>
            )}
            {hostListingLocked ? (
              <div
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-on-surface-variant/50 dark:text-night-500 cursor-not-allowed"
                title="Editing is temporarily disabled for your account."
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" />
                <span>Edit</span>
              </div>
            ) : (
              <Link
                to={`/host/experiences/${id}/edit`}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-700 transition-colors"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" />
                <span>Edit</span>
              </Link>
            )}
            {exp.status === "approved" && (
              <button
                type="button"
                onClick={() => {
                  onManageSchedule(exp);
                  setOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-700 transition-colors"
              >
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" />
                <span>Manage Schedule</span>
              </button>
            )}
            {exp.status === "approved" && !expired && (
              <button
                type="button"
                disabled={scheduleLocked}
                onClick={() => {
                  if (scheduleLocked) return;
                  onReschedule(exp);
                  setOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title={scheduleLocked ? scheduleLockTitle : undefined}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-on-surface-variant" />
                <span>Set Next Date</span>
              </button>
            )}
            {canStop && (
              <>
                <div className="my-1 border-t border-outline-variant/20 dark:border-night-700" />
                <button
                  type="button"
                  disabled={stopLocked}
                  onClick={() => {
                    if (stopLocked) return;
                    onStop(exp);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-error hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  title={stopLockTitle}
                >
                  <Ban className="h-3.5 w-3.5 shrink-0" />
                  <span>Stop</span>
                </button>
              </>
            )}
            {exp.paused && exp.status === "approved" && <button type="button" onClick={() => { onResume(exp); setOpen(false); }} className="w-full px-4 py-2.5 text-left text-sm font-semibold text-primary hover:bg-surface">Resume</button>}
            {isExpiredOrStopped && (
              <>
                <div className="my-1 border-t border-outline-variant/20 dark:border-night-700" />
                <button
                  type="button"
                  disabled={deleteLocked}
                  onClick={() => {
                    if (deleteLocked) return;
                    onDelete(exp);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left whitespace-nowrap text-error hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  title={deleteLockTitle}
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Delete listing</span>
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ─── stop confirmation modal ────────────────────────── */
function StopModal({
  exp,
  onClose,
  onConfirm,
  isPending,
}: {
  exp: Experience;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, isPending]);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto overflow-x-hidden bg-black/55 p-4 backdrop-blur-sm isolate [pointer-events:auto]"
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-10 my-auto w-full max-w-sm rounded-2xl border border-outline-variant/20 bg-white p-6 shadow-2xl dark:border-night-600 dark:bg-night-900 max-h-[min(90vh,520px)] overflow-y-auto outline-none"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-destructive/15 dark:bg-destructive/25 flex items-center justify-center shrink-0 ring-1 ring-destructive/25">
            <Ban className="h-5 w-5 text-destructive" />
          </div>
          <div className="min-w-0">
            <h3 className="font-headline font-bold text-on-surface dark:text-night-100">
              Stop this experience?
            </h3>
            <p className="text-xs text-on-surface-variant dark:text-night-400 mt-0.5 line-clamp-2 break-words">
              {exp.title}
            </p>
          </div>
        </div>

        <p className="text-sm text-on-surface-variant dark:text-night-300 leading-relaxed mb-6">
          It will no longer accept bookings and will disappear from the public
          catalog. You can bring it back anytime by rescheduling. Reviews and
          booking history are preserved.
        </p>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-stretch border-t border-outline-variant/15 dark:border-night-700 pt-5 -mx-6 px-6 -mb-6 pb-6 bg-surface-container-low/80 dark:bg-night-800/80 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl border-2 border-outline-variant/35 dark:border-night-500 bg-white dark:bg-night-900 text-sm font-semibold text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-destructive text-destructive-foreground text-sm font-bold shadow-md shadow-destructive/30 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-900 disabled:opacity-60 disabled:cursor-not-allowed transition-opacity flex items-center justify-center gap-2"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Ban className="h-4 w-4 shrink-0" />
            )}
            Stop listing
          </button>
        </div>
      </div>
    </div>,
    getHostModalContainer(),
  );
}

/* ─── delete confirmation modal ────────────────────────── */
function DeleteExperienceModal({
  exp,
  onClose,
  onConfirm,
  isPending,
}: {
  exp: Experience;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, isPending]);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto overflow-x-hidden bg-black/55 p-4 backdrop-blur-sm isolate [pointer-events:auto]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-experience-modal-title"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-10 my-auto w-full max-w-sm rounded-2xl border border-outline-variant/20 bg-white p-6 shadow-2xl dark:border-night-600 dark:bg-night-900 max-h-[min(90vh,520px)] overflow-y-auto outline-none"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-destructive/15 dark:bg-destructive/25 flex items-center justify-center shrink-0 ring-1 ring-destructive/25">
            <Trash2 className="h-5 w-5 text-destructive" />
          </div>
          <div className="min-w-0">
            <h3
              id="delete-experience-modal-title"
              className="font-headline font-bold text-on-surface dark:text-night-100"
            >
              Delete this experience?
            </h3>
            <p className="text-xs text-on-surface-variant dark:text-night-400 mt-0.5 line-clamp-2 break-words">
              {exp.title}
            </p>
          </div>
        </div>

        <p className="text-sm text-on-surface-variant dark:text-night-300 leading-relaxed mb-6">
          This removes the experience from Endebeto. Past bookings and invoices are kept.
        </p>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-stretch border-t border-outline-variant/15 dark:border-night-700 pt-5 -mx-6 px-6 -mb-6 pb-6 bg-surface-container-low/80 dark:bg-night-800/80 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl border-2 border-outline-variant/35 dark:border-night-500 bg-white dark:bg-night-900 text-sm font-semibold text-on-surface dark:text-night-100 hover:bg-surface dark:hover:bg-night-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-destructive text-destructive-foreground text-sm font-bold shadow-md shadow-destructive/30 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 dark:focus-visible:ring-offset-night-900 disabled:opacity-60 disabled:cursor-not-allowed transition-opacity flex items-center justify-center gap-2"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 shrink-0" />
            )}
            Remove experience
          </button>
        </div>
      </div>
    </div>,
    getHostModalContainer(),
  );
}

/* ─── experience card ────────────────────────────────── */
function ExpCard({
  exp,
  onReschedule,
  onManageSchedule,
  onStop,
  onResume,
  onDelete,
  hostListingLocked,
}: {
  exp: Experience;
  onReschedule: (e: Experience) => void;
  onManageSchedule: (e: Experience) => void;
  onStop: (e: Experience) => void;
  onResume: (e: Experience) => void;
  onDelete: (e: Experience) => void;
  hostListingLocked: boolean;
}) {
  const isSuspended = exp.status === "approved" && exp.suspended;
  const isPaused = exp.status === "approved" && exp.paused;
  const expired = exp.status === "approved" && !exp.suspended && isExpired(exp);
  const hasUpcomingBookings = (exp.upcomingBookingsCount ?? 0) > 0;
  const s = statusCfg[exp.status ?? "pending"] ?? statusCfg.pending;
  const Icon = isSuspended ? AlertCircle : expired ? Clock : s.icon;
  const id = exp._id ?? exp.id;
  const suspendedBadgeCls =
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700";
  const expiredBadgeCls =
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800";
  const badgeCls = isSuspended
    ? suspendedBadgeCls
    : expired
      ? expiredBadgeCls
      : s.cls;
  const badgeLabel = isSuspended ? "Suspended" : isPaused ? "Stopped" : expired ? "Expired" : s.label;

  return (
    <div className="bg-white dark:bg-night-900 rounded-2xl border border-outline-variant/10 dark:border-night-700 shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group">
      {/*
        Top block must stack above the card body, or the ⋮ menu (absolute, extends below
        the image) is painted under the next sibling. Image alone uses overflow-hidden
        for hover scale + rounded top — not the whole top block, or the menu is clipped
        at the image / body line.
      */}
      <div className="relative z-20">
        <div className="h-44 overflow-hidden rounded-t-2xl bg-surface-container dark:bg-night-800">
          <img
            src={exp.imageCover}
            alt={exp.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "/imgs/image1.jpg";
            }}
          />
        </div>
        <span
          className={`absolute top-3 left-3 z-10 flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border ${badgeCls}`}
        >
          <Icon className="h-3 w-3" />
          {badgeLabel}
        </span>
        <div className="absolute top-2.5 right-2.5 z-30">
          <ActionMenu
            exp={exp}
            onReschedule={onReschedule}
            onManageSchedule={onManageSchedule}
            onStop={onStop}
            onResume={onResume}
            onDelete={onDelete}
            hostListingLocked={hostListingLocked}
            hasUpcomingBookings={hasUpcomingBookings}
          />
        </div>
      </div>

      {/* body — below the top block in paint order; keep z-0 so open menu stays on top */}
      <div className="relative z-0 p-5">
        <h3 className="font-headline font-bold text-sm text-on-surface dark:text-night-100 mb-2 leading-tight line-clamp-2">
          {exp.title}
        </h3>

        {isSuspended && exp.suspensionReason && (
          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/25 border border-amber-200/60 dark:border-amber-800/40 rounded-lg px-3 py-2 mb-3 leading-relaxed">
            <span className="font-bold">Platform: </span>
            {exp.suspensionReason}
          </p>
        )}

        <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">
          <span className="flex items-center gap-1 text-xs text-on-surface-variant dark:text-night-400">
            <MapPin className="h-3 w-3" />
            {exp.location}
          </span>
          <span className="flex items-center gap-1 text-xs text-on-surface-variant dark:text-night-400">
            <Timer className="h-3 w-3" />
            {exp.duration}
          </span>
          <span className="flex items-center gap-1 text-xs text-on-surface-variant dark:text-night-400">
            <Users className="h-3 w-3" />
            Up to {exp.maxGuests}
          </span>
        </div>

        {/* rating + price */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1">
            {exp.ratingsQuantity > 0 ? (
              <>
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-xs font-bold text-on-surface dark:text-night-100">
                  {exp.ratingsAverage}
                </span>
                <span className="text-xs text-on-surface-variant dark:text-night-500">
                  ({exp.ratingsQuantity})
                </span>
              </>
            ) : (
              <span className="text-xs text-on-surface-variant dark:text-night-500">
                No reviews yet
              </span>
            )}
          </div>
          <span className="text-sm font-headline font-bold text-primary dark:text-mint-400">
            ETB {exp.price.toLocaleString()}
          </span>
        </div>

        {/* next date / reschedule prompt */}
        {exp.status === "approved" && (
          <div className="pt-3 border-t border-outline-variant/10 dark:border-night-700">
            {expired ? (
              <button
                type="button"
                disabled={hostListingLocked || hasUpcomingBookings}
                onClick={() => {
                  if (!hostListingLocked && !hasUpcomingBookings)
                    onReschedule(exp);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-700/40 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title={
                  hasUpcomingBookings
                    ? "You can’t set a new date while guests have upcoming bookings for this run."
                    : hostListingLocked
                      ? "Scheduling is disabled for your account."
                      : undefined
                }
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reschedule —{" "}
                {exp.nextOccurrenceAt ? "past date" : "no date set"}
              </button>
            ) : (
              <div>
                <p className="text-xs text-on-surface-variant dark:text-night-400 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Next:{" "}
                  <strong className="text-on-surface dark:text-night-100 ml-1">
                    {fmtDate(exp.nextOccurrenceAt)}
                  </strong>
                </p>
                {hasUpcomingBookings && (
                  <p className="text-[10px] text-amber-800 dark:text-amber-300 mt-1.5 leading-snug">
                    {exp.upcomingBookingsCount} upcoming guest booking
                    {(exp.upcomingBookingsCount ?? 0) > 1 ? "s" : ""} — the next
                    date is locked. Contact support if you need an exception.
                  </p>
                )}
              </div>
            )}

            <div className="mt-2.5 pt-2 border-t border-outline-variant/10 dark:border-night-800">
              <button
                type="button"
                onClick={() => onManageSchedule(exp)}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary dark:text-mint-400 text-xs font-bold transition-colors"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Schedule &amp; Availability Slots
              </button>
            </div>
          </div>
        )}

        {/* rejection reason */}
        {exp.status === "rejected" && (
          <div className="mt-3 pt-3 border-t border-outline-variant/10 dark:border-night-700">
            <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed line-clamp-2">
              {(exp as Experience & { rejectionReason?: string })
                .rejectionReason ?? "Rejected by editorial team."}
            </p>
            {hostListingLocked ? (
              <p className="mt-2 text-xs text-on-surface-variant">
                Editing is temporarily disabled. Contact support if you need
                help.
              </p>
            ) : (
              <Link
                to={`/host/experiences/${id}/edit`}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-mint-400 hover:underline"
              >
                <Pencil className="h-3 w-3" /> Edit &amp; Resubmit
              </Link>
            )}
          </div>
        )}

        {exp.status === "pending" && (
          <div className="mt-3 pt-3 border-t border-outline-variant/10 dark:border-night-700">
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Under review — you'll be notified within 48 hours.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── main page ──────────────────────────────────────── */
export default function HostExperiences() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const listingLocked =
    user?.hostStatus === "approved" && user?.hostListingSuspended === true;

  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<TabFilter>("all");
  const [rescheduleExp, setReschedule] = useState<Experience | null>(null);
  const [scheduleExp, setScheduleExp] = useState<Experience | null>(null);
  const [stopExp, setStopExp] = useState<Experience | null>(null);
  const [deleteExp, setDeleteExp] = useState<Experience | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // U-M9: every listing, not just the first page of 50.
  const { data, isLoading, isError } = useQuery(myExperiencesQuery());

  const exps: Experience[] = data ?? NO_EXPERIENCES;

  useEffect(() => {
    const targetId = searchParams.get("scheduleExp");
    if (targetId && exps.length > 0) {
      const match = exps.find((e) => (e._id || e.id) === targetId);
      if (match) {
        setScheduleExp(match);
        setSearchParams(
          (p) => {
            const next = new URLSearchParams(p);
            next.delete("scheduleExp");
            return next;
          },
          { replace: true },
        );
      }
    }
  }, [searchParams, exps, setSearchParams]);

  const stopMutation = useMutation({
    mutationFn: (id: string) => experiencesService.stop(id),
    onSuccess: async () => {
      toast.success("Experience stopped. You can reschedule it anytime.");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: hostQueryKeys.experiences.all(),
        }),
        queryClient.invalidateQueries({ queryKey: hostQueryKeys.dashboard() }),
      ]);
      setStopExp(null);
    },
    onError: (err: unknown) => {
      toast.error(getFriendlyErrorMessage(err, "Failed to stop experience."));
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => experiencesService.resume(id),
    onSuccess: async (res, id) => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: hostQueryKeys.experiences.all() }), queryClient.invalidateQueries({ queryKey: hostQueryKeys.dashboard() })]);
      const target = exps.find((exp) => (exp._id ?? exp.id) === id);
      if (res.data.data.needsSchedule && target) { setScheduleExp(target); toast.info("Add a session to start taking bookings again."); }
      else toast.success("Experience resumed.");
    },
    onError: (err: unknown) => toast.error(getFriendlyErrorMessage(err, "Failed to resume experience.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => experiencesService.delete(id),
    onSuccess: async () => {
      toast.success("Experience deleted successfully.");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: hostQueryKeys.experiences.all(),
        }),
        queryClient.invalidateQueries({ queryKey: hostQueryKeys.dashboard() }),
      ]);
      setDeleteExp(null);
    },
    onError: (err: unknown) => {
      toast.error(getFriendlyErrorMessage(err, "Failed to delete experience."));
    },
  });

  const counts: Record<TabFilter, number> = {
    all: exps.length,
    approved: exps.filter((e) => e.status === "approved" && !isExpired(e))
      .length,
    expired: exps.filter((e) => e.status === "approved" && isExpired(e)).length,
    pending: exps.filter((e) => e.status === "pending").length,
    rejected: exps.filter((e) => e.status === "rejected").length,
  };

  const filtered = exps.filter((e) => {
    let matchTab = true;
    if (tab === "all") matchTab = true;
    else if (tab === "approved")
      matchTab = e.status === "approved" && !isExpired(e);
    else if (tab === "expired")
      matchTab = e.status === "approved" && isExpired(e);
    else if (tab === "pending") matchTab = e.status === "pending";
    else if (tab === "rejected") matchTab = e.status === "rejected";

    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.location.toLowerCase().includes(q);
    return matchTab && matchSearch;
  });

  const tabs: { key: TabFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "approved", label: "Live" },
    { key: "expired", label: "Needs Date" },
    { key: "pending", label: "Pending Review" },
    { key: "rejected", label: "Rejected" },
  ];

  return (
    <>
      {rescheduleExp && (
        <RescheduleModal
          exp={rescheduleExp}
          onClose={() => setReschedule(null)}
        />
      )}
      {scheduleExp && (
        <HostScheduleManagerModal
          experience={scheduleExp}
          onClose={() => setScheduleExp(null)}
        />
      )}
      {stopExp && (
        <StopModal
          exp={stopExp}
          onClose={() => !stopMutation.isPending && setStopExp(null)}
          onConfirm={() => stopMutation.mutate(stopExp._id ?? stopExp.id)}
          isPending={stopMutation.isPending}
        />
      )}
      {deleteExp && (
        <DeleteExperienceModal
          exp={deleteExp}
          onClose={() => !deleteMutation.isPending && setDeleteExp(null)}
          onConfirm={() => deleteMutation.mutate(deleteExp._id ?? deleteExp.id)}
          isPending={deleteMutation.isPending}
        />
      )}

      <main className="p-10 max-w-[1440px]">
        {listingLocked && (
          <div className="mb-8 flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl">
            <div className="w-9 h-9 rounded-xl bg-amber-200/80 dark:bg-amber-900/50 flex items-center justify-center shrink-0">
              <MegaphoneOff className="h-4 w-4 text-amber-900 dark:text-amber-200" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-950 dark:text-amber-100">
                Listing changes are limited
              </p>
              <p className="text-xs text-amber-900/80 dark:text-amber-200/90 mt-1 leading-relaxed">
                You can still view the public page of your live experiences, but
                you cannot create, edit, reschedule, or stop a listing until
                this is lifted.
              </p>
            </div>
          </div>
        )}

        {/* ── Header ──────────────────────────────────── */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-headline font-extrabold text-primary dark:text-mint-400 tracking-tight">
              My Experiences
            </h1>
            <p className="text-on-surface-variant dark:text-night-400 mt-1">
              Manage and monitor all your hosted experiences.
            </p>
          </div>
          {listingLocked ? (
            <div
              className="inline-flex items-center gap-2 bg-primary/40 text-white/90 font-semibold px-6 py-3 rounded-xl text-sm cursor-not-allowed"
              title="You cannot create new experiences while listing management is limited."
            >
              <Plus className="h-4 w-4" /> New Experience
            </div>
          ) : (
            <Link
              to="/host/experiences/create"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-6 py-3 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all text-sm"
            >
              <Plus className="h-4 w-4" /> New Experience
            </Link>
          )}
        </div>

        {/* ── Stats strip ─────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: "Total",
              value: counts.all,
              color: "text-primary dark:text-mint-400",
              c1: "rgba(0,82,52,0.12)",
              c2: "rgba(0,82,52,0.07)",
            },
            {
              label: "Live on site",
              value: exps.filter(
                (e) => e.status === "approved" && !e.suspended && !isExpired(e),
              ).length,
              color: "text-emerald-600 dark:text-mint-400",
              c1: "rgba(5,150,105,0.15)",
              c2: "rgba(5,150,105,0.08)",
            },
            {
              label: "Suspended",
              value: exps.filter((e) => e.status === "approved" && e.suspended)
                .length,
              color: "text-amber-700 dark:text-amber-400",
              c1: "rgba(180,83,9,0.12)",
              c2: "rgba(180,83,9,0.06)",
            },
            {
              label: "Pending Review",
              value: counts.pending,
              color: "text-amber-600 dark:text-amber-400",
              c1: "rgba(217,119,6,0.12)",
              c2: "rgba(217,119,6,0.06)",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="relative bg-white dark:bg-night-900 rounded-2xl p-5 border border-outline-variant/10 dark:border-night-700 shadow-sm overflow-hidden group"
            >
              <div
                className="absolute -right-6 -top-6 w-32 h-32 rounded-full group-hover:scale-125 transition-transform duration-500"
                style={{ background: s.c1 }}
              />
              <div
                className="absolute -right-2 -top-2 w-16 h-16 rounded-full group-hover:scale-110 transition-transform duration-500"
                style={{ background: s.c2 }}
              />
              <p
                className={`relative text-2xl font-headline font-black ${s.color}`}
              >
                {isLoading ? "—" : s.value}
              </p>
              <p className="relative text-xs text-on-surface-variant dark:text-night-400 mt-0.5 font-medium">
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* ── Filter bar ──────────────────────────────── */}
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-1 bg-surface-container-low dark:bg-night-800 rounded-xl p-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  tab === t.key
                    ? "bg-white dark:bg-night-700 text-primary dark:text-mint-400 shadow-sm"
                    : "text-on-surface-variant dark:text-night-400 hover:text-on-surface dark:hover:text-night-50"
                }`}
              >
                {t.label}
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    tab === t.key
                      ? "bg-primary/10 text-primary dark:bg-mint-400/15 dark:text-mint-400"
                      : "bg-outline-variant/20 dark:bg-night-700 text-on-surface-variant dark:text-night-400"
                  }`}
                >
                  {counts[t.key]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-on-surface-variant dark:text-night-400" />
            <input
              type="text"
              placeholder="Search experiences…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-white dark:bg-night-800 border border-outline-variant/30 dark:border-night-600 rounded-xl text-sm text-on-surface dark:text-night-100 placeholder:text-on-surface-variant/50 dark:placeholder:text-night-500 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/10 transition-all w-60"
            />
          </div>
        </div>

        {/* ── Body ──────────────────────────────────────── */}
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-primary dark:text-mint-400" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <AlertCircle className="h-12 w-12 text-error mb-4" />
            <p className="font-headline font-bold text-on-surface dark:text-night-100 mb-1">
              Failed to load experiences
            </p>
            <p className="text-sm text-on-surface-variant dark:text-night-400">
              Please refresh the page to try again.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-surface-container dark:bg-night-800 flex items-center justify-center mx-auto mb-4">
              <SlidersHorizontal className="h-6 w-6 text-on-surface-variant dark:text-night-500" />
            </div>
            <p className="font-headline font-bold text-on-surface dark:text-night-100 mb-1">
              No experiences found
            </p>
            <p className="text-sm text-on-surface-variant dark:text-night-400 mb-6">
              {search
                ? "Try a different search term."
                : tab === "all"
                  ? "You haven't added any experiences yet."
                  : tab === "approved"
                    ? "No live listings with an upcoming date — check Needs Date or Pending."
                    : tab === "expired"
                      ? "No expired listings. Past or unset dates appear in this tab."
                      : tab === "pending"
                        ? "No experiences currently waiting for review."
                        : "No rejected experiences."}
            </p>
            {!search &&
              tab !== "expired" &&
              (listingLocked ? (
                <p className="text-xs text-on-surface-variant dark:text-night-500">
                  New experiences can&apos;t be created while listing changes
                  are limited.
                </p>
              ) : (
                <Link
                  to="/host/experiences/create"
                  className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-6 py-2.5 rounded-xl text-sm hover:bg-primary/90 transition-colors"
                >
                  <Plus className="h-4 w-4" /> Create Your First Experience
                </Link>
              ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((exp) => (
              <ExpCard
                key={exp._id ?? exp.id}
                exp={exp}
                onReschedule={setReschedule}
                onManageSchedule={setScheduleExp}
                onStop={setStopExp}
                onResume={(exp) => resumeMutation.mutate(exp._id ?? exp.id)}
                onDelete={setDeleteExp}
                hostListingLocked={listingLocked}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
