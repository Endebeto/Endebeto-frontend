import { useState, useRef, useMemo, useId } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { hostQueryKeys } from "@/lib/hostQueryKeys";
import {
  FileEdit,
  Banknote,
  ImageIcon,
  MapPin,
  CheckCircle2,
  Circle,
  Star,
  MessageCircle,
  ShieldCheck,
  Lock,
  AlertCircle,
  Info,
  Calendar,
  Repeat,
  Sparkles,
} from "lucide-react";
import LocationPicker, { type PinLocation } from "@/components/LocationPicker";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { experiencesService } from "@/services/experiences.service";
import { slotsService } from "@/services/slots.service";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { EXPERIENCE_DESCRIPTION_FORMAT_HINT } from "@/components/ExperienceDescriptionMarkdown";
import { HostExperienceDescriptionToolbar } from "@/components/HostExperienceDescriptionToolbar";
import { CancellationPolicyField } from "@/components/host/CancellationPolicyField";
import {
  DAYS_OF_WEEK,
  MIN_LEAD_MS,
  computeRecurringSessions,
  hostCategoryOptions,
  isDuplicateTitle,
  validateCreateSchedule,
  validateExperience,
} from "@/lib/experienceForm";
import {
  formatSessionDate,
  sessionDateKey,
  sessionInputToISO,
  toSessionDateTimeInput,
  SESSION_TIME_ZONE_LABEL,
} from "@/lib/sessionTime";
import { myExperiencesQuery } from "@/lib/hostExperiencesQuery";
import { useExperienceForm } from "@/hooks/useExperienceForm";
import { useObjectUrl, useObjectUrls } from "@/hooks/useObjectUrls";
import { ExperienceSuccessModal } from "@/components/host-experience-form/ExperienceSuccessModal";
import { CoverImageField, GalleryField } from "@/components/host-experience-form/ImageFields";
import { ExperienceFormSteps } from "@/components/host-experience-form/ExperienceFormSteps";
import { HOST_SHARE_PERCENT_LABEL, PLATFORM_FEE_PERCENT_LABEL } from "@/lib/platformFee";
import { FieldError } from "@/components/host-experience-form/FieldError";
import {
  EXPERIENCE_INPUT_CLS as inputCls,
  EXPERIENCE_INPUT_ERROR_CLS as inputErrorCls,
} from "@/components/host-experience-form/formStyles";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Addis calendar date `days` from now ("YYYY-MM-DD"). */
const addisDateInDays = (days: number) => sessionDateKey(Date.now() + days * DAY_MS);
const ZONE_HINT = `(Addis Ababa time, ${SESSION_TIME_ZONE_LABEL})`;

/** Outcome shown in the dialog after the listing is submitted. */
type SubmitResult = {
  experienceId: string | null;
  sessionsCreated: number;
  /** The listing saved, but its sessions could not be created (U-H3). */
  sessionsFailed: boolean;
};

/* ─── main component ─────────────────────────────────── */
export default function HostCreateExperience() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const fid = useId();

  // Use only the categories the host was approved to offer. Hosts approved
  // before the approvedCategories field existed get the full list.
  const categoryOptions = hostCategoryOptions(user?.approvedCategories);
  const defaultCategory = categoryOptions[0] ?? "";

  const {
    form,
    setForm,
    bind,
    setField,
    durationValue,
    durationUnit,
    changeDurationValue,
    changeDurationUnit,
    errors,
    setErrors,
    clearError,
  } = useExperienceForm({
    title: "",
    summary: "",
    description: "",
    category: defaultCategory,
    price: "",
    duration: "",
    maxGuests: "",
    cancellationPolicy: "24h",
    nextOccurrenceAt: "",
    location: "",
    address: "",
  });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [pin, setPin] = useState<PinLocation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  // ── Schedule mode & recurring configuration (Addis Ababa wall time) ──
  const [scheduleMode, setScheduleMode] = useState<"recurring" | "single">("recurring");
  const [recurringDays, setRecurringDays] = useState<number[]>([0, 6]); // weekends
  const [recurringTime, setRecurringTime] = useState("10:00");
  const [recurringStartDate, setRecurringStartDate] = useState(() => addisDateInDays(1));
  const [recurringEndDate, setRecurringEndDate] = useState(() => addisDateInDays(28));

  const toggleDay = (dayVal: number) => {
    setRecurringDays((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal].sort(),
    );
    clearError("schedule");
  };

  const recurringRule = useMemo(
    () => ({
      daysOfWeek: recurringDays,
      timeOfDay: recurringTime,
      startDate: recurringStartDate,
      endDate: recurringEndDate,
    }),
    [recurringDays, recurringTime, recurringStartDate, recurringEndDate],
  );

  // First session at least 24h ahead and how many sessions the rule makes.
  const recurringPreview = useMemo(
    () =>
      scheduleMode === "recurring"
        ? computeRecurringSessions(recurringRule)
        : { firstIso: "", count: 0 },
    [scheduleMode, recurringRule],
  );

  const scheduleIssue =
    scheduleMode === "recurring"
      ? validateCreateSchedule({ mode: "recurring", ...recurringRule })
      : validateCreateSchedule({ mode: "single", nextOccurrenceAt: form.nextOccurrenceAt });

  // Fetch all of the host's experiences to enforce the anti-clone title check.
  const { data: myExperiences = [] } = useQuery({
    ...myExperiencesQuery(),
    staleTime: 30_000,
  });
  const duplicateTitle = isDuplicateTitle(form.title, myExperiences);

  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const coverPreview = useObjectUrl(coverFile);
  const galleryPreview = useObjectUrls(galleryFiles);

  const removeGallery = (i: number) =>
    setGalleryFiles((p) => p.filter((_, idx) => idx !== i));

  const validationInput = {
    title: form.title,
    category: form.category,
    maxGuests: form.maxGuests,
    description: form.description,
    price: form.price,
    durationValue,
    hasCover: !!coverFile,
    location: form.location,
    duplicateTitle,
    schedule: scheduleIssue,
  };

  /* determine which sections have content (for step indicator) */
  const liveCheck = validateExperience(validationInput).errors;
  const infoFilled = !liveCheck.title && !liveCheck.description;
  const scheduleFilled =
    !liveCheck.price && !!form.duration && !liveCheck.maxGuests && !scheduleIssue;
  const mediaFilled = !!coverFile;
  const locationFilled = !!form.location.trim();
  const stepStatus = [infoFilled, scheduleFilled, mediaFilled, locationFilled];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateExperience(validationInput);
    setErrors(validation.errors);
    if (!validation.isValid) {
      toast.error(
        `Please complete required fields: ${validation.missingLabels.slice(0, 3).join(", ")}${validation.missingLabels.length > 3 ? "..." : ""}`,
      );
      if (validation.firstErrorId) {
        const el = document.getElementById(validation.firstErrorId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          const focusable = el.querySelector<HTMLElement>(
            "input:not([type=file]), textarea, select, button",
          );
          focusable?.focus();
        }
      }
      return;
    }

    const nextOccIso =
      scheduleMode === "recurring"
        ? recurringPreview.firstIso
        : sessionInputToISO(form.nextOccurrenceAt);

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      // Auto-generate summary from description / title to satisfy backend requirement
      const autoSummary =
        (form.description.trim().split("\n")[0] || form.title.trim()).slice(0, 140) ||
        "Authentic local Ethiopian experience";
      fd.append("summary", autoSummary);
      fd.append("description", form.description.trim());
      fd.append("category", form.category);
      fd.append("price", form.price);
      fd.append("duration", form.duration);
      fd.append("maxGuests", form.maxGuests);
      fd.append("cancellationPolicy", form.cancellationPolicy);
      fd.append("nextOccurrenceAt", nextOccIso);
      fd.append("location", form.location.trim());
      if (form.address) fd.append("address", form.address.trim());
      if (pin?.lat) fd.append("latitude", String(pin.lat));
      if (pin?.lng) fd.append("longitude", String(pin.lng));
      if (coverFile) fd.append("imageCover", coverFile);
      galleryFiles.forEach((f) => fd.append("images", f));

      const res = await experiencesService.create(fd);
      // Tolerate { data: { data: exp } }, { data: exp } or a bare exp.
      type MaybeWrappedExp = { _id?: string; id?: string; data?: MaybeWrappedExp };
      const body = res.data as unknown as MaybeWrappedExp;
      const createdExp = body?.data?.data || body?.data || body;
      const expId = createdExp?._id || createdExp?.id || null;

      // U-H3: the listing is saved at this point. If its sessions fail, say
      // so instead of reporting success — it has no bookable dates.
      let sessionsCreated = 0;
      let sessionsFailed = false;
      if (!expId) {
        sessionsFailed = true;
        logger.warn("Experience created but no id was returned; sessions not created.");
      } else if (scheduleMode === "recurring") {
        try {
          const batchRes = await slotsService.createRecurringSlots(expId, {
            recurring: recurringRule,
            maxGuests: Number(form.maxGuests) || undefined,
            price: Number(form.price) || undefined,
          });
          sessionsCreated = batchRes.data?.results || recurringPreview.count;
          toast.success(`Generated ${sessionsCreated} recurring sessions!`);
        } catch (slotErr) {
          sessionsFailed = true;
          logger.warn("Could not batch-generate slots:", slotErr);
          toast.error(
            `Your listing was saved, but its sessions couldn't be created: ${getFriendlyErrorMessage(slotErr, "please add them from Manage Schedule.")}`,
          );
        }
      } else if (nextOccIso) {
        try {
          await slotsService.createSingleSlot(expId, {
            startTime: nextOccIso,
            maxGuests: Number(form.maxGuests) || undefined,
            price: Number(form.price) || undefined,
          });
          sessionsCreated = 1;
        } catch (slotErr) {
          sessionsFailed = true;
          logger.warn("Could not create initial slot:", slotErr);
          toast.error(
            `Your listing was saved, but its session couldn't be created: ${getFriendlyErrorMessage(slotErr, "please add it from Manage Schedule.")}`,
          );
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: hostQueryKeys.experiences.all(),
        }),
        queryClient.invalidateQueries({ queryKey: hostQueryKeys.dashboard() }),
      ]);
      setResult({ experienceId: expId, sessionsCreated, sessionsFailed });
    } catch (err: unknown) {
      const backendMsg = (err as { response?: { data?: { message?: string } } })?.response
        ?.data?.message;
      toast.error(
        backendMsg ||
          getFriendlyErrorMessage(err, "Failed to submit experience. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const scheduleManagerPath = result?.experienceId
    ? `/host/experiences?scheduleExp=${result.experienceId}`
    : "/host/experiences";

  const ids = {
    title: `${fid}-title`,
    titleError: `${fid}-title-error`,
    category: `${fid}-category`,
    maxGuests: `${fid}-maxGuests`,
    description: `${fid}-description`,
    price: `${fid}-price`,
    duration: `${fid}-duration`,
    durationUnit: `${fid}-duration-unit`,
    recurringTime: `${fid}-recurring-time`,
    recurringStart: `${fid}-recurring-start`,
    recurringEnd: `${fid}-recurring-end`,
    single: `${fid}-single`,
    scheduleError: `${fid}-schedule-error`,
    location: `${fid}-location`,
    address: `${fid}-address`,
  };

  return (
    <>
      {result && (
        <ExperienceSuccessModal
          title={result.sessionsFailed ? "Listing Saved — Sessions Missing" : "Experience Submitted!"}
          tone={result.sessionsFailed ? "warning" : "success"}
          onClose={() => navigate("/host/experiences")}
        >
          {result.sessionsFailed ? (
            <p className="text-on-surface-variant dark:text-night-400 mb-6 leading-relaxed text-xs">
              Your listing was saved and submitted for review, but its sessions couldn&apos;t be
              created, so guests can&apos;t book it yet. Open <strong>Manage Schedule</strong> for
              this listing (on My Experiences) to add dates.
            </p>
          ) : (
            <>
              {result.sessionsCreated > 0 ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-mint-400 bg-primary/10 dark:bg-mint-400/15 py-1.5 px-3.5 rounded-full mb-3">
                  <Repeat className="h-3.5 w-3.5" aria-hidden /> {result.sessionsCreated}{" "}
                  {result.sessionsCreated === 1 ? "session" : "sessions"} pre-scheduled
                </div>
              ) : null}
              <p className="text-on-surface-variant dark:text-night-400 mb-6 leading-relaxed text-xs">
                Your listing has been submitted for review. Our editorial team will review the
                details and notify you within 48 hours. Your scheduled dates are active and saved!
              </p>
            </>
          )}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => navigate(scheduleManagerPath)}
              className="w-full py-3.5 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
            >
              <Calendar className="h-4 w-4" aria-hidden />
              {result.sessionsFailed ? "Add Sessions in Schedule Manager" : "View & Manage Schedule"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/host/experiences")}
              className="w-full py-3 text-primary dark:text-mint-400 font-bold hover:bg-surface dark:hover:bg-night-800 rounded-xl transition-colors text-sm"
            >
              View My Experiences
            </button>
            <button
              type="button"
              onClick={() => navigate("/host-dashboard")}
              className="w-full py-2.5 text-on-surface-variant dark:text-night-400 hover:text-on-surface text-xs font-semibold transition-colors"
            >
              Go to Host Dashboard
            </button>
          </div>
        </ExperienceSuccessModal>
      )}

      <main className="px-6 md:px-10 lg:px-12 py-10 max-w-7xl mx-auto">
        {/* ── Page Header + Progress ─────────────────────── */}
        <header className="mb-12 text-center max-w-2xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-headline font-extrabold text-primary dark:text-mint-400 tracking-tight mb-8">
            Host a New Journey
          </h1>
          <ExperienceFormSteps stepStatus={stepStatus} />
        </header>

        {/* ── Form + Sidebar ────────────────────────────── */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* ── LEFT: form sections ── */}
          <div className="lg:col-span-8 space-y-8">
            {/* ─ Basic Information ─ */}
            <section
              id="section-info"
              className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-xl bg-secondary-container/40 dark:bg-mint-900/30 text-primary dark:text-mint-400">
                  <FileEdit className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="text-2xl font-headline font-bold text-primary dark:text-mint-400">
                  Basic Information
                </h2>
              </div>

              <div className="space-y-6">
                <div id="field-title">
                  <label
                    htmlFor={ids.title}
                    className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Experience Title <span className="text-error">*</span>
                  </label>
                  <input
                    id={ids.title}
                    type="text"
                    placeholder="e.g. Traditional Coffee Ceremony in the Simien Foothills"
                    value={form.title}
                    onChange={bind("title")}
                    aria-invalid={errors.title ? true : undefined}
                    aria-describedby={errors.title ? ids.titleError : undefined}
                    className={cn(inputCls, errors.title && inputErrorCls)}
                  />
                  <FieldError id={ids.titleError} message={errors.title} />
                  {duplicateTitle && !errors.title && (
                    <p className="mt-1.5 text-xs text-error dark:text-red-400 flex items-center gap-1 font-medium">
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden />
                      You already have an active experience with this title.
                      Please choose a unique title.
                    </p>
                  )}
                  <p className="mt-1.5 text-xs text-on-surface-variant dark:text-night-400">
                    Keep it catchy and descriptive (minimum 10 characters).
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div id="field-category">
                    <label
                      htmlFor={ids.category}
                      className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                    >
                      Category <span className="text-error">*</span>
                      <Lock className="h-3 w-3 text-on-surface-variant dark:text-night-500" aria-hidden />
                    </label>
                    <select
                      id={ids.category}
                      value={form.category}
                      onChange={bind("category")}
                      className={cn(inputCls, errors.category && inputErrorCls)}
                    >
                      {categoryOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors.category} />
                    <p className="mt-1.5 text-xs text-on-surface-variant dark:text-night-400">
                      Limited to your approved host categories.
                    </p>
                  </div>
                  <div id="field-maxGuests">
                    <label
                      htmlFor={ids.maxGuests}
                      className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                    >
                      Max Guests <span className="text-error">*</span>
                    </label>
                    <input
                      id={ids.maxGuests}
                      type="number"
                      min={1}
                      max={100}
                      placeholder="e.g. 8"
                      value={form.maxGuests}
                      onChange={bind("maxGuests")}
                      aria-invalid={errors.maxGuests ? true : undefined}
                      className={cn(inputCls, errors.maxGuests && inputErrorCls)}
                    />
                    <FieldError message={errors.maxGuests} />
                  </div>
                </div>

                <CancellationPolicyField
                  value={form.cancellationPolicy}
                  onChange={(next) =>
                    setForm((p) => ({ ...p, cancellationPolicy: next }))
                  }
                />

                <div id="field-description">
                  <label
                    htmlFor={ids.description}
                    className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Full Description <span className="text-error">*</span>
                  </label>
                  <HostExperienceDescriptionToolbar
                    textareaRef={descriptionRef}
                    value={form.description}
                    onChange={(next) => setField("description", next)}
                  />
                  <textarea
                    id={ids.description}
                    ref={descriptionRef}
                    rows={8}
                    placeholder="Describe the soul of your experience. What will guests smell, see, and feel?"
                    value={form.description}
                    onChange={bind("description")}
                    aria-invalid={errors.description ? true : undefined}
                    className={cn(
                      `${inputCls} resize-y min-h-[140px]`,
                      errors.description && inputErrorCls,
                    )}
                  />
                  <FieldError message={errors.description} />
                  <p className="mt-1.5 text-xs text-on-surface-variant dark:text-night-400">
                    {form.description.length} characters (minimum 20 characters)
                  </p>
                  <p className="mt-1.5 text-[11px] text-on-surface-variant dark:text-night-500 leading-snug">
                    {EXPERIENCE_DESCRIPTION_FORMAT_HINT}
                  </p>
                </div>
              </div>
            </section>

            {/* ─ Schedule & Pricing ─ */}
            <section
              id="section-schedule"
              className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-xl bg-[#ffddb8]/40 text-[#653e00]">
                  <Banknote className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="text-2xl font-headline font-bold text-primary dark:text-mint-400">
                  Schedule &amp; Pricing
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div id="field-price">
                  <label
                    htmlFor={ids.price}
                    className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Price Per Guest (ETB) <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-on-surface-variant dark:text-night-400">
                      ETB
                    </span>
                    <input
                      id={ids.price}
                      type="number"
                      min={1}
                      placeholder="1200"
                      value={form.price}
                      onChange={bind("price")}
                      aria-invalid={errors.price ? true : undefined}
                      className={cn(`${inputCls} pl-14`, errors.price && inputErrorCls)}
                    />
                  </div>
                  <FieldError message={errors.price} />
                </div>

                <div id="field-duration">
                  <label
                    htmlFor={ids.duration}
                    className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Duration <span className="text-error">*</span>
                  </label>
                  <div className="flex gap-2.5">
                    <div className="relative flex-1 min-w-0">
                      <input
                        id={ids.duration}
                        type="number"
                        min="1"
                        max="365"
                        placeholder="e.g. 3"
                        value={durationValue}
                        onChange={(e) => changeDurationValue(e.target.value)}
                        aria-invalid={errors.duration ? true : undefined}
                        className={cn(
                          inputCls,
                          "w-full min-w-0 px-3.5 py-3.5",
                          errors.duration && inputErrorCls,
                        )}
                      />
                    </div>
                    <select
                      id={ids.durationUnit}
                      aria-label="Duration unit"
                      value={durationUnit}
                      onChange={(e) => changeDurationUnit(e.target.value as "hours" | "days")}
                      className="w-28 sm:w-32 shrink-0 bg-white dark:bg-night-800 border border-outline-variant/40 dark:border-night-700 rounded-xl px-4 py-3.5 text-sm font-medium text-on-surface dark:text-night-100 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all cursor-pointer"
                    >
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                    </select>
                  </div>
                  {errors.duration ? (
                    <FieldError message={errors.duration} />
                  ) : form.duration ? (
                    <p className="mt-1.5 text-xs text-on-surface-variant dark:text-night-400">
                      Standardized format:{" "}
                      <strong className="text-primary dark:text-mint-400 font-semibold">
                        {form.duration}
                      </strong>
                    </p>
                  ) : null}
                </div>
              </div>

              {/* ── Schedule Configuration & Recurrence ── */}
              <div
                id="field-schedule"
                className="pt-6 border-t border-outline-variant/20 dark:border-night-800 space-y-6"
              >
                <fieldset>
                  <legend className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2">
                    How do you want to schedule this experience? <span className="text-error">*</span>
                  </legend>
                  <p className="text-xs text-on-surface-variant dark:text-night-400 mb-4">
                    Choose whether this experience repeats regularly or starts on a single date.
                    All session times are in Addis Ababa time ({SESSION_TIME_ZONE_LABEL}).
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      aria-pressed={scheduleMode === "recurring"}
                      onClick={() => {
                        setScheduleMode("recurring");
                        clearError("schedule");
                      }}
                      className={`p-4 rounded-2xl border text-left transition-all ${
                        scheduleMode === "recurring"
                          ? "border-primary bg-primary/5 dark:bg-mint-400/10 ring-2 ring-primary/40 shadow-sm"
                          : "border-outline-variant/30 hover:border-primary/40 bg-surface-container-lowest dark:bg-night-800/40"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <Repeat className="h-4 w-4 text-primary" aria-hidden />
                        <span className="font-headline font-bold text-sm text-on-surface dark:text-night-100">
                          Recurring Schedule (Recommended)
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant dark:text-night-400 leading-relaxed">
                        Automatically generates sessions across selected weekdays within your date window.
                      </p>
                    </button>

                    <button
                      type="button"
                      aria-pressed={scheduleMode === "single"}
                      onClick={() => {
                        setScheduleMode("single");
                        clearError("schedule");
                      }}
                      className={`p-4 rounded-2xl border text-left transition-all ${
                        scheduleMode === "single"
                          ? "border-primary bg-primary/5 dark:bg-mint-400/10 ring-2 ring-primary/40 shadow-sm"
                          : "border-outline-variant/30 hover:border-primary/40 bg-surface-container-lowest dark:bg-night-800/40"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <Calendar className="h-4 w-4 text-primary" aria-hidden />
                        <span className="font-headline font-bold text-sm text-on-surface dark:text-night-100">
                          Single Date Only
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant dark:text-night-400 leading-relaxed">
                        Pick one specific date &amp; time now. You can add more sessions later from Manage Schedule.
                      </p>
                    </button>
                  </div>
                </fieldset>

                {errors.schedule && (
                  <div
                    id={ids.scheduleError}
                    className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
                    <span className="font-medium">{errors.schedule}</span>
                  </div>
                )}

                {/* ─ Mode A: Recurring Schedule Builder ─ */}
                {scheduleMode === "recurring" && (
                  <div className="p-5 rounded-2xl bg-surface-container-lowest dark:bg-night-800/40 border border-outline-variant/20 dark:border-night-700/60 space-y-5">
                    {/* Repeat on Days */}
                    <fieldset>
                      <legend className="block text-xs font-bold text-on-surface dark:text-night-100 uppercase tracking-wider mb-2">
                        Repeat On Days of Week *
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK.map((d) => {
                          const isSelected = recurringDays.includes(d.value);
                          return (
                            <button
                              key={d.value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => toggleDay(d.value)}
                              className={`w-12 h-11 rounded-xl font-headline text-xs font-bold transition-all border ${
                                isSelected
                                  ? "bg-primary text-white border-primary shadow-sm"
                                  : "bg-white dark:bg-night-800 border-outline-variant/30 text-on-surface dark:text-night-200 hover:border-primary/40"
                              }`}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {/* Time & Date Range */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label
                          htmlFor={ids.recurringTime}
                          className="block text-xs font-bold text-on-surface-variant dark:text-night-400 mb-1.5"
                        >
                          Session Start Time (24h) * {ZONE_HINT}
                        </label>
                        <input
                          id={ids.recurringTime}
                          type="time"
                          value={recurringTime}
                          onChange={(e) => {
                            setRecurringTime(e.target.value);
                            clearError("schedule");
                          }}
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={ids.recurringStart}
                          className="block text-xs font-bold text-on-surface-variant dark:text-night-400 mb-1.5"
                        >
                          Start Date *
                        </label>
                        <input
                          id={ids.recurringStart}
                          type="date"
                          min={addisDateInDays(1)}
                          value={recurringStartDate}
                          onChange={(e) => {
                            setRecurringStartDate(e.target.value);
                            clearError("schedule");
                          }}
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={ids.recurringEnd}
                          className="block text-xs font-bold text-on-surface-variant dark:text-night-400 mb-1.5"
                        >
                          End Date *
                        </label>
                        <input
                          id={ids.recurringEnd}
                          type="date"
                          min={recurringStartDate}
                          value={recurringEndDate}
                          onChange={(e) => {
                            setRecurringEndDate(e.target.value);
                            clearError("schedule");
                          }}
                          className={inputCls}
                        />
                      </div>
                    </div>

                    {/* Live Calculation / Schedule Summary Preview */}
                    <div
                      className="p-3.5 rounded-xl bg-primary/10 dark:bg-mint-400/15 border border-primary/20 flex items-start gap-2.5 text-xs text-primary dark:text-mint-300"
                      aria-live="polite"
                    >
                      <Sparkles className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
                      <div>
                        {recurringPreview.count > 0 && recurringPreview.firstIso ? (
                          <span>
                            <strong>{recurringPreview.count} sessions</strong> will be automatically scheduled, starting on{" "}
                            <strong>
                              {formatSessionDate(recurringPreview.firstIso, {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}{" "}
                              at {recurringTime} {SESSION_TIME_ZONE_LABEL}
                            </strong>.
                          </span>
                        ) : (
                          <span>
                            Please select at least one weekday and ensure start date is at least 1 day from today.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ─ Mode B: Single Date Picker ─ */}
                {scheduleMode === "single" && (
                  <div className="p-5 rounded-2xl bg-surface-container-lowest dark:bg-night-800/40 border border-outline-variant/20 dark:border-night-700/60 space-y-3">
                    <label
                      htmlFor={ids.single}
                      className="block text-xs font-bold text-on-surface dark:text-night-100 uppercase tracking-wider mb-1"
                    >
                      Next Occurrence Date &amp; Time * <span className="normal-case">{ZONE_HINT}</span>
                    </label>
                    <input
                      id={ids.single}
                      type="datetime-local"
                      min={toSessionDateTimeInput(Date.now() + MIN_LEAD_MS)}
                      value={form.nextOccurrenceAt}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, nextOccurrenceAt: e.target.value }));
                        clearError("schedule");
                      }}
                      aria-invalid={errors.schedule ? true : undefined}
                      aria-describedby={errors.schedule ? ids.scheduleError : undefined}
                      className={cn(inputCls, errors.schedule && inputErrorCls)}
                    />
                    <p className="text-xs text-on-surface-variant dark:text-night-400">
                      Must be at least 24 hours from now. You can manage and add more sessions anytime.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 p-4 bg-surface-container-low dark:bg-night-800 rounded-xl flex items-start gap-3">
                <Star className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 fill-amber-400" aria-hidden />
                <p className="text-xs text-on-surface-variant dark:text-night-400 leading-relaxed">
                  You keep{" "}
                  <strong className="text-on-surface dark:text-night-100">
                    {HOST_SHARE_PERCENT_LABEL}
                  </strong>{" "}
                  of each booking. Endebeto's {PLATFORM_FEE_PERCENT_LABEL} platform commission is
                  automatically deducted. You can update the next occurrence
                  date anytime after approval.
                </p>
              </div>
            </section>

            {/* ─ Gallery ─ */}
            <section
              id="section-media"
              className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-xl bg-secondary-container/40 dark:bg-mint-900/30 text-primary dark:text-mint-400">
                  <ImageIcon className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="text-2xl font-headline font-bold text-primary dark:text-mint-400">
                  Gallery
                </h2>
              </div>

              <div className="space-y-6">
                <CoverImageField
                  required
                  previewUrl={coverPreview}
                  error={errors.coverFile}
                  onPick={(f) => {
                    setCoverFile(f);
                    clearError("coverFile");
                  }}
                  onRemove={() => setCoverFile(null)}
                />

                <GalleryField
                  note="(up to 5 — optional but strongly recommended)"
                  items={galleryPreview.map((url, i) => ({
                    key: `${galleryFiles[i]?.name ?? "file"}-${i}`,
                    url,
                  }))}
                  onAdd={(f) => setGalleryFiles((p) => (p.length < 5 ? [...p, f] : p))}
                  onRemove={removeGallery}
                />
              </div>
            </section>

            {/* ─ Location ─ */}
            <section
              id="section-location"
              className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-xl bg-[#ffddb8]/40 text-[#653e00]">
                  <MapPin className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="text-2xl font-headline font-bold text-primary dark:text-mint-400">
                  Meetup Location
                </h2>
              </div>

              <div className="space-y-5">
                <div id="field-location">
                  <label
                    htmlFor={ids.location}
                    className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Location Name <span className="text-error">*</span>
                  </label>
                  <input
                    id={ids.location}
                    type="text"
                    placeholder="e.g. Tomoca Coffee Roasters, Piazza — Addis Ababa"
                    value={form.location}
                    onChange={bind("location")}
                    aria-invalid={errors.location ? true : undefined}
                    className={cn(inputCls, errors.location && inputErrorCls)}
                  />
                  <FieldError message={errors.location} />
                </div>

                <div>
                  <label
                    htmlFor={ids.address}
                    className="block text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Street Address
                  </label>
                  <textarea
                    id={ids.address}
                    rows={2}
                    placeholder="Woreda 01, House Number 42, Addis Ababa"
                    value={form.address}
                    onChange={bind("address")}
                    className={`${inputCls} resize-none`}
                  />
                </div>

                <div className="flex gap-3 rounded-xl border border-primary/20 dark:border-mint-500/25 bg-primary/5 dark:bg-mint-950/35 px-4 py-3 text-sm text-on-surface-variant dark:text-night-300 leading-relaxed">
                  <Info
                    className="h-5 w-5 shrink-0 text-primary dark:text-mint-400 mt-0.5"
                    aria-hidden
                  />
                  <p>
                    <span className="font-semibold text-on-surface dark:text-night-100">
                      Use the map
                    </span>
                    {" — "}
                    Search for your meetup spot or tap the map to drop a pin. We
                    use those coordinates (not just the text above) to place
                    your listing on the map and set the city guests can search
                    by.
                  </p>
                </div>

                <LocationPicker
                  onChange={(loc) => {
                    setPin(loc.lat ? loc : null);
                    if (loc.displayName && !form.location) {
                      setForm((p) => ({
                        ...p,
                        location: loc.displayName
                          .split(",")
                          .slice(0, 2)
                          .join(",")
                          .trim(),
                      }));
                    }
                    clearError("location");
                  }}
                />
              </div>
            </section>

            {/* ─ Form actions ─ */}
            <div className="flex items-center justify-end pt-2 pb-8 gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-10 py-4 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-3 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden />
                    Submitting…
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5" aria-hidden />
                    Submit for Review
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ── RIGHT: sticky sidebar ── */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
            {/* Host Success Tip */}
            <div className="bg-primary-container dark:bg-primary-container text-white rounded-2xl p-8 shadow-xl relative overflow-hidden">
              <div
                className="absolute top-0 right-0 -mr-8 -mt-8 w-40 h-40 rounded-full blur-3xl pointer-events-none"
                style={{ background: "rgba(6,78,59,0.6)" }}
              />
              <div className="relative z-10">
                <h3 className="text-xl font-headline font-bold mb-4">
                  Host Success Tip
                </h3>
                <p className="text-white/80 text-sm leading-relaxed mb-6">
                  "Experiences with at least 4 high-quality photos receive{" "}
                  <strong className="text-[#ffddb8]">2.5×</strong> more bookings
                  than those with only one."
                </p>
                <div className="flex items-center gap-2 text-[#ffddb8]">
                  <Star className="h-4 w-4 fill-[#ffddb8]" aria-hidden />
                  <span className="text-xs font-bold uppercase tracking-widest">
                    Heritage Level: Pro
                  </span>
                </div>
              </div>
            </div>

            {/* Verification Steps */}
            <div className="bg-tertiary-container dark:bg-[#3d2400] rounded-2xl p-8 shadow-sm border border-outline-variant/10 dark:border-night-700">
              <h3 className="text-lg font-headline font-bold text-white mb-5">
                Verification Steps
              </h3>
              <ul className="space-y-4">
                {[
                  {
                    done: true,
                    label: "Identity Confirmed",
                    sub: "Government ID verified on 12/04/24",
                  },
                  {
                    done: true,
                    label: "Host Onboarding",
                    sub: "Heritage Standards course completed",
                  },
                  {
                    done: false,
                    label: "Experience Audit",
                    sub: "Will begin after submission",
                  },
                ].map((item) => (
                  <li
                    key={item.label}
                    className={`flex items-start gap-3 ${!item.done ? "opacity-50" : ""}`}
                  >
                    {item.done ? (
                      <CheckCircle2 className="h-5 w-5 text-amber-400 fill-amber-400 shrink-0 mt-0.5" aria-hidden />
                    ) : (
                      <Circle className="h-5 w-5 text-white/50 shrink-0 mt-0.5" aria-hidden />
                    )}
                    <div>
                      <p className="text-sm font-bold text-white">
                        {item.label}
                      </p>
                      <p className="text-xs text-white/60 mt-0.5">{item.sub}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Form completeness */}
            <div className="bg-white dark:bg-night-900 rounded-2xl p-6 border border-outline-variant/10 dark:border-night-700 shadow-sm">
              <h3 className="text-sm font-headline font-bold text-on-surface dark:text-night-100 uppercase tracking-widest mb-4">
                Form Progress
              </h3>
              <div className="space-y-2.5">
                {[
                  {
                    id: "section-info",
                    label: "Basic Information",
                    done: infoFilled,
                    hasError: !!(
                      errors.title ||
                      errors.category ||
                      errors.maxGuests ||
                      errors.description
                    ),
                  },
                  {
                    id: "section-schedule",
                    label: "Schedule & Pricing",
                    done: scheduleFilled,
                    hasError: !!(
                      errors.price ||
                      errors.duration ||
                      errors.schedule
                    ),
                  },
                  {
                    id: "section-media",
                    label: "Cover Photo",
                    done: mediaFilled,
                    hasError: !!errors.coverFile,
                  },
                  {
                    id: "section-location",
                    label: "Location",
                    done: locationFilled,
                    hasError: !!errors.location,
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      document
                        .getElementById(item.id)
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="w-full flex items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg hover:bg-surface-container transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {item.hasError ? (
                        <AlertCircle className="h-4 w-4 text-red-500 shrink-0" aria-hidden />
                      ) : item.done ? (
                        <CheckCircle2 className="h-4 w-4 text-primary dark:text-mint-400 shrink-0" aria-hidden />
                      ) : (
                        <Circle className="h-4 w-4 text-outline-variant dark:text-night-600 shrink-0" aria-hidden />
                      )}
                      <span
                        className={`text-sm ${
                          item.hasError
                            ? "text-red-600 dark:text-red-400 font-semibold"
                            : item.done
                            ? "text-on-surface dark:text-night-100 font-medium"
                            : "text-on-surface-variant dark:text-night-400"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-primary dark:text-mint-400 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity font-semibold">
                      Jump to &rarr;
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-4 h-1.5 bg-outline-variant/20 dark:bg-night-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary dark:bg-mint-500 rounded-full transition-all duration-500"
                  style={{
                    width: `${(stepStatus.filter(Boolean).length / 4) * 100}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-on-surface-variant dark:text-night-400 mt-2 text-right">
                {stepStatus.filter(Boolean).length} / 4 sections complete
              </p>
            </div>

            {/* Need Help */}
            <div className="p-6 border-2 border-dashed border-outline-variant/40 dark:border-night-700 rounded-2xl">
              <h3 className="text-sm font-headline font-bold text-primary dark:text-mint-400 uppercase tracking-widest mb-3">
                Need Help?
              </h3>
              <p className="text-sm text-on-surface-variant dark:text-night-400 mb-4 leading-relaxed">
                Our curator support team is available 24/7 to help you craft the
                perfect experience listing.
              </p>
              <button
                type="button"
                className="w-full py-2.5 rounded-xl border border-primary dark:border-mint-400 text-primary dark:text-mint-400 font-bold text-sm hover:bg-primary hover:text-white dark:hover:bg-mint-400/10 transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                Chat with an Expert
              </button>
            </div>
          </div>
        </form>
      </main>
    </>
  );
}
