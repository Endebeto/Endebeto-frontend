import { useState, useRef, useEffect, useId } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
  ArrowLeft,
  ShieldCheck,
  Lock,
  AlertTriangle,
  Loader2,
  Info,
  CalendarDays,
} from "lucide-react";
import LocationPicker, { type PinLocation } from "@/components/LocationPicker";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import {
  experiencesService,
  type Experience,
} from "@/services/experiences.service";
import { slotsService } from "@/services/slots.service";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { EXPERIENCE_DESCRIPTION_FORMAT_HINT } from "@/components/ExperienceDescriptionMarkdown";
import { HostExperienceDescriptionToolbar } from "@/components/HostExperienceDescriptionToolbar";
import { CancellationPolicyField } from "@/components/host/CancellationPolicyField";
import { HOST_SHARE_PERCENT_LABEL, PLATFORM_FEE_PERCENT_LABEL } from "@/lib/platformFee";
import {
  MAX_GALLERY_PHOTOS,
  hostCategoryOptions,
  isDuplicateTitle,
  resolveNextOccurrenceUpdate,
  validateExperience,
  type ExperienceFieldKey,
} from "@/lib/experienceForm";
import {
  formatSessionDateTime,
  toSessionDateTimeInput,
  SESSION_TIME_ZONE_LABEL,
} from "@/lib/sessionTime";
import { myExperiencesQuery } from "@/lib/hostExperiencesQuery";
import { useExperienceForm } from "@/hooks/useExperienceForm";
import { useObjectUrl, useObjectUrls } from "@/hooks/useObjectUrls";
import { ExperienceSuccessModal } from "@/components/host-experience-form/ExperienceSuccessModal";
import { CoverImageField, GalleryField } from "@/components/host-experience-form/ImageFields";
import { ExperienceFormSteps } from "@/components/host-experience-form/ExperienceFormSteps";
import { FieldError } from "@/components/host-experience-form/FieldError";
import {
  EXPERIENCE_INPUT_CLS as inputCls,
  EXPERIENCE_INPUT_ERROR_CLS as inputErrorCls,
} from "@/components/host-experience-form/formStyles";

/** Fields the booking lock freezes (they are not sent while locked). */
const LOCKED_FIELDS: ExperienceFieldKey[] = [
  "title",
  "category",
  "maxGuests",
  "price",
  "duration",
  "schedule",
  "location",
];

/* ─── main component ─────────────────────────────────── */
export default function HostEditExperience() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const fid = useId();

  const approvedCategories = user?.approvedCategories ?? [];
  const categorySelectOptions = hostCategoryOptions(approvedCategories);

  const [loading, setLoading] = useState(true);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockedReason, setLockedReason] = useState("");
  /** Listing's dates come from its sessions (U-H1): the date field is read-only. */
  const [slotBased, setSlotBased] = useState(false);
  /** Prefilled values, to send only what the host changed. */
  const [initialNextInput, setInitialNextInput] = useState("");
  const [initialTitle, setInitialTitle] = useState("");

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
    load,
  } = useExperienceForm({
    title: "",
    summary: "",
    description: "",
    category: categorySelectOptions[0] ?? "",
    price: "",
    duration: "",
    maxGuests: "",
    cancellationPolicy: "24h",
    nextOccurrenceAt: "",
    location: "",
    address: "",
  });

  const [pin, setPin] = useState<PinLocation | null>(null);

  /* existing image state — separate from new file uploads */
  const [existingCover, setExistingCover] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newCoverFile, setNewCoverFile] = useState<File | null>(null);
  const [newGalleryFiles, setNewGalleryFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  // All of the host's listings, for the duplicate-title check (U-M6).
  const { data: myExperiences = [] } = useQuery({
    ...myExperiencesQuery(),
    staleTime: 30_000,
  });

  /* ── load experience + check booking lock ── */
  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [expRes, availRes, slotCount] = await Promise.all([
          experiencesService.getMyOne(id),
          experiencesService.getAvailability(id),
          // Any session at all (past ones included) means the backend derives
          // nextOccurrenceAt from the sessions; a manual date would be overwritten.
          slotsService
            .getExperienceSlots(id, { from: new Date(0).toISOString(), includeCancelled: true })
            .then((r) => r.data?.data?.slots?.length ?? 0)
            .catch((err: unknown) => {
              logger.warn("Could not load sessions for experience", id, err);
              return 0;
            }),
        ]);
        const exp = expRes.data.data.data;
        setExperience(exp);
        setSlotBased(slotCount > 0);

        /* Pre-fill form (session time shown in Addis wall time) */
        const nextInput = exp.nextOccurrenceAt ? toSessionDateTimeInput(exp.nextOccurrenceAt) : "";
        setInitialNextInput(nextInput);
        setInitialTitle(exp.title ?? "");
        load({
          title: exp.title ?? "",
          summary: exp.summary ?? "",
          description: exp.description ?? "",
          category: exp.category ?? approvedCategories[0] ?? "",
          price: exp.price != null ? String(exp.price) : "",
          duration: exp.duration ?? "",
          maxGuests: exp.maxGuests != null ? String(exp.maxGuests) : "",
          cancellationPolicy: exp.cancellationPolicy ?? "24h",
          nextOccurrenceAt: nextInput,
          location: exp.location ?? "",
          address: exp.address ?? "",
        });
        setExistingCover(exp.imageCover ?? null);
        setExistingImages(exp.images ?? []);

        if (exp.latitude && exp.longitude) {
          setPin({
            lat: exp.latitude,
            lng: exp.longitude,
            displayName: exp.location ?? "",
          });
        }

        /* Check booking lock. Mirrors backend `checkBookingLock`:
           only lock when there are upcoming bookings AND the listing is still
           scheduled for a future date. Expired or unscheduled listings stay
           editable so the host can update info before rescheduling. */
        const { booked, maxGuests: mg } = availRes.data.data;
        const nextAt = exp.nextOccurrenceAt
          ? new Date(exp.nextOccurrenceAt)
          : null;
        const hasFutureDate = !!nextAt && nextAt.getTime() > Date.now();
        if (booked > 0 && hasFutureDate) {
          setIsLocked(true);
          setLockedReason(
            `${booked} of ${mg} guest slot${booked > 1 ? "s" : ""} already booked — sensitive fields are locked.`,
          );
        }
      } catch {
        toast.error("Failed to load experience.");
        navigate("/host/experiences");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const newCoverPreview = useObjectUrl(newCoverFile);
  const newGalleryPreview = useObjectUrls(newGalleryFiles);
  const coverPreview = newCoverPreview ?? existingCover;
  const galleryItems = [
    ...existingImages.map((url) => ({ key: url, url })),
    ...newGalleryPreview.map((url, i) => ({
      key: `new-${newGalleryFiles[i]?.name ?? "file"}-${i}`,
      url,
    })),
  ];

  const removeGalleryItem = (index: number) => {
    if (index < existingImages.length) {
      setExistingImages((p) => p.filter((_, i) => i !== index));
    } else {
      const newIdx = index - existingImages.length;
      setNewGalleryFiles((p) => p.filter((_, i) => i !== newIdx));
    }
  };

  const suspended = experience?.suspended === true;
  /** Bookings normally lock sensitive fields; platform suspension unlocks them so the host can remediate. */
  const effectiveLocked = isLocked && !suspended;

  const titleChanged =
    form.title.trim().toLowerCase() !== initialTitle.trim().toLowerCase();
  // Only flag a clash the host introduces now; never against this listing itself.
  const duplicateTitle = titleChanged && isDuplicateTitle(form.title, myExperiences, id);

  const nextUpdate = resolveNextOccurrenceUpdate(initialNextInput, form.nextOccurrenceAt, {
    slotBased,
  });

  const validationInput = {
    title: form.title,
    category: form.category,
    maxGuests: form.maxGuests,
    description: form.description,
    price: form.price,
    durationValue,
    hasCover: !!(newCoverFile || existingCover),
    location: form.location,
    duplicateTitle,
    schedule: nextUpdate.error
      ? { error: nextUpdate.error, missing: "Next occurrence (min 24h ahead)" }
      : null,
  };
  const validationOpts = { skip: effectiveLocked ? LOCKED_FIELDS : [] };

  /* step completeness */
  const liveCheck = validateExperience(validationInput, validationOpts).errors;
  const infoFilled = !liveCheck.title && !liveCheck.description;
  const scheduleFilled =
    !liveCheck.price && !liveCheck.duration && !liveCheck.maxGuests && !liveCheck.schedule;
  const mediaFilled = !liveCheck.coverFile;
  const locationFilled = !liveCheck.location;
  const stepStatus = [infoFilled, scheduleFilled, mediaFilled, locationFilled];

  const lockedCls = `${inputCls} opacity-60 cursor-not-allowed bg-surface-container dark:bg-night-800/60 border-outline-variant/20`;

  const fieldCls = (sensitive: boolean, error?: string) =>
    effectiveLocked && sensitive ? lockedCls : cn(inputCls, error && inputErrorCls);

  /** Builds the FormData payload for saving edits. */
  const buildFormData = () => {
    const fd = new FormData();
    const summaryToSave =
      form.summary.trim() ||
      (form.description.trim().split("\n")[0] || form.title.trim()).slice(0, 140) ||
      "Authentic local Ethiopian experience";
    fd.append("summary", summaryToSave);
    fd.append("description", form.description);
    // Policy applies to new bookings only, so it stays editable when locked.
    fd.append("cancellationPolicy", form.cancellationPolicy);
    if (!effectiveLocked) {
      fd.append("title", form.title);
      fd.append("category", form.category);
      fd.append("price", form.price);
      fd.append("duration", form.duration);
      fd.append("maxGuests", form.maxGuests);
      // U-H1: only a changed date is sent, as a UTC instant from Addis wall time.
      if (nextUpdate.iso) fd.append("nextOccurrenceAt", nextUpdate.iso);
      fd.append("location", form.location);
      if (form.address) fd.append("address", form.address);
    }
    if (pin?.lat) {
      fd.append("latitude", String(pin.lat));
      fd.append("longitude", String(pin.lng));
    }
    if (newCoverFile) fd.append("imageCover", newCoverFile);
    newGalleryFiles.forEach((f) => fd.append("images", f));
    existingImages.forEach((url) => fd.append("keepImages", url));
    return fd;
  };

  /* ── save changes (keep current status) ── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    const validation = validateExperience(validationInput, validationOpts);
    setErrors(validation.errors);
    if (!validation.isValid) {
      toast.error(
        `Please fix: ${validation.missingLabels.slice(0, 3).join(", ")}${validation.missingLabels.length > 3 ? "..." : ""}`,
      );
      if (validation.firstErrorId) {
        const el = document.getElementById(validation.firstErrorId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.querySelector<HTMLElement>(
            "input:not([type=file]):not([disabled]), textarea, select:not([disabled]), button",
          )?.focus();
        }
      }
      return;
    }

    setSubmitting(true);
    try {
      await experiencesService.update(id, buildFormData());
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: hostQueryKeys.experiences.all(),
        }),
        queryClient.invalidateQueries({
          queryKey: hostQueryKeys.experiences.detail(id),
        }),
        queryClient.invalidateQueries({ queryKey: hostQueryKeys.dashboard() }),
      ]);
      setSuccess(true);
    } catch (err: unknown) {
      const backendMsg = (err as { response?: { data?: { message?: string } } })?.response
        ?.data?.message;
      toast.error(
        backendMsg ||
        getFriendlyErrorMessage(
          err,
          "Failed to save changes. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ── loading state ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary dark:text-mint-400" aria-label="Loading" />
      </div>
    );
  }

  if (!experience) return null;

  const ids = {
    title: `${fid}-title`,
    category: `${fid}-category`,
    maxGuests: `${fid}-maxGuests`,
    description: `${fid}-description`,
    price: `${fid}-price`,
    duration: `${fid}-duration`,
    next: `${fid}-next`,
    nextError: `${fid}-next-error`,
    location: `${fid}-location`,
    address: `${fid}-address`,
  };
  const expId = experience._id ?? experience.id ?? id;

  return (
    <>
      {success && (
        <ExperienceSuccessModal
          title="Changes Saved"
          onClose={() => navigate("/host/experiences")}
        >
          <p className="text-on-surface-variant dark:text-night-400 mb-8 leading-relaxed">
            Your experience has been updated successfully.
          </p>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate("/host-dashboard")}
              className="w-full py-4 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold transition-colors"
            >
              Go to Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate("/host/experiences")}
              className="w-full py-4 text-primary dark:text-mint-400 font-bold hover:bg-surface dark:hover:bg-night-800 rounded-xl transition-colors"
            >
              View My Experiences
            </button>
          </div>
        </ExperienceSuccessModal>
      )}

      <main className="px-6 md:px-10 lg:px-12 py-10 max-w-7xl mx-auto">
        {/* ── Page Header ─────────────────────────────────── */}
        <header className="mb-12 text-center max-w-2xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-headline font-extrabold text-primary dark:text-mint-400 tracking-tight mb-8">
            Edit Experience
          </h1>
          <ExperienceFormSteps stepStatus={stepStatus} />
        </header>

        {/* ── Platform suspension ─────────────────────────── */}
        {suspended && (
          <div className="mb-8 flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200/60 dark:border-red-800/40 rounded-xl max-w-4xl mx-auto">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden />
            <div>
              <p className="text-sm font-bold text-red-800 dark:text-red-300">
                Listing suspended by the platform
              </p>
              <p className="text-xs text-red-700/90 dark:text-red-400/90 mt-0.5 leading-relaxed">
                {experience.suspensionReason?.trim()
                  ? experience.suspensionReason
                  : "Update your listing to address the platform request. All fields are editable while suspended."}
              </p>
            </div>
          </div>
        )}

        {/* ── Booking-lock banner (not applied during platform suspension) ── */}
        {effectiveLocked && (
          <div className="mb-8 flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-700/40 rounded-xl max-w-4xl mx-auto">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden />
            <div>
              <p className="text-sm font-bold text-amber-700 dark:text-amber-300">
                Some fields are locked
              </p>
              <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-0.5 leading-relaxed">
                {lockedReason} You can still update the description and photos.
              </p>
            </div>
          </div>
        )}

        {/* ── Form + Sidebar ────────────────────────────── */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* ── LEFT: form sections ── */}
          <div className="lg:col-span-8 space-y-8">
            {/* ─ Basic Information ─ */}
            <section className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700">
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
                    className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Experience Title <span className="text-error">*</span>
                    {effectiveLocked && (
                      <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                    )}
                  </label>
                  <input
                    id={ids.title}
                    type="text"
                    placeholder="e.g. Traditional Coffee Ceremony in the Simien Foothills"
                    value={form.title}
                    onChange={bind("title")}
                    disabled={effectiveLocked}
                    aria-invalid={errors.title ? true : undefined}
                    className={fieldCls(true, errors.title)}
                  />
                  <FieldError message={errors.title} />
                  {duplicateTitle && !errors.title && (
                    <FieldError message="You already have an active experience with this title. Please choose a unique title." />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div id="field-category">
                    <label
                      htmlFor={ids.category}
                      className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                    >
                      Category{" "}
                      <Lock className="h-3 w-3 text-on-surface-variant dark:text-night-500" aria-hidden />
                    </label>
                    <select
                      id={ids.category}
                      value={form.category}
                      onChange={bind("category")}
                      disabled={effectiveLocked}
                      className={fieldCls(true, errors.category)}
                    >
                      {categorySelectOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors.category} />
                    <p className="mt-1.5 text-xs text-on-surface-variant dark:text-night-400">
                      {approvedCategories.length > 0
                        ? "You can only publish in the themes approved for your host account."
                        : "All standard themes are shown until your application lists approved themes."}
                    </p>
                  </div>
                  <div id="field-maxGuests">
                    <label
                      htmlFor={ids.maxGuests}
                      className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                    >
                      Max Guests <span className="text-error">*</span>
                      {effectiveLocked && (
                        <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                      )}
                    </label>
                    <input
                      id={ids.maxGuests}
                      type="number"
                      min={1}
                      max={100}
                      placeholder="e.g. 8"
                      value={form.maxGuests}
                      onChange={bind("maxGuests")}
                      disabled={effectiveLocked}
                      aria-invalid={errors.maxGuests ? true : undefined}
                      className={fieldCls(true, errors.maxGuests)}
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
                    placeholder="Describe the soul of your experience…"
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
            <section className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700">
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-xl bg-[#ffddb8]/40 text-[#653e00]">
                  <Banknote className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="text-2xl font-headline font-bold text-primary dark:text-mint-400">
                  Schedule &amp; Pricing
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div id="field-price">
                  <label
                    htmlFor={ids.price}
                    className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Price (ETB) <span className="text-error">*</span>
                    {effectiveLocked && (
                      <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                    )}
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
                      disabled={effectiveLocked}
                      aria-invalid={errors.price ? true : undefined}
                      className={`${fieldCls(true, errors.price)} pl-14`}
                    />
                  </div>
                  <FieldError message={errors.price} />
                </div>

                <div id="field-duration">
                  <label
                    htmlFor={ids.duration}
                    className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Duration <span className="text-error">*</span>
                    {effectiveLocked && (
                      <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                    )}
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
                        disabled={effectiveLocked}
                        aria-invalid={errors.duration ? true : undefined}
                        className={`${fieldCls(true, errors.duration)} w-full min-w-0 px-3.5 py-3`}
                      />
                    </div>
                    <select
                      aria-label="Duration unit"
                      value={durationUnit}
                      onChange={(e) => changeDurationUnit(e.target.value as "hours" | "days")}
                      disabled={effectiveLocked}
                      className={`w-28 sm:w-32 shrink-0 bg-white dark:bg-night-800 border rounded-xl px-3 py-3 text-sm font-medium text-on-surface dark:text-night-100 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all ${
                        effectiveLocked
                          ? "opacity-60 cursor-not-allowed border-outline-variant/20 dark:border-night-700 bg-surface-container-low/50"
                          : "border-outline-variant/40 dark:border-night-700 cursor-pointer"
                      }`}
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

                <div id="field-schedule" className="md:col-span-2">
                  {slotBased ? (
                    <div className="rounded-xl border border-primary/20 dark:border-mint-500/25 bg-primary/5 dark:bg-mint-950/35 px-4 py-3 text-sm text-on-surface-variant dark:text-night-300 leading-relaxed flex gap-3">
                      <CalendarDays className="h-5 w-5 shrink-0 text-primary dark:text-mint-400 mt-0.5" aria-hidden />
                      <div>
                        <p className="font-semibold text-on-surface dark:text-night-100">
                          Next session:{" "}
                          {experience.nextOccurrenceAt
                            ? formatSessionDateTime(experience.nextOccurrenceAt)
                            : "none scheduled"}
                        </p>
                        <p className="text-xs mt-0.5">
                          This listing&apos;s dates come from its sessions. To add, move or cancel
                          dates, use{" "}
                          <Link
                            to={`/host/experiences?scheduleExp=${expId}`}
                            className="font-semibold text-primary dark:text-mint-400 underline underline-offset-2"
                          >
                            Manage Schedule
                          </Link>
                          .
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <label
                        htmlFor={ids.next}
                        className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                      >
                        Next Occurrence{" "}
                        <span className="font-normal text-on-surface-variant dark:text-night-400">
                          (Addis Ababa time, {SESSION_TIME_ZONE_LABEL})
                        </span>
                        {initialNextInput && <span className="text-error">*</span>}
                        {effectiveLocked && (
                          <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                        )}
                      </label>
                      <input
                        id={ids.next}
                        type="datetime-local"
                        value={form.nextOccurrenceAt}
                        onChange={bind("nextOccurrenceAt")}
                        disabled={effectiveLocked}
                        aria-invalid={errors.schedule ? true : undefined}
                        aria-describedby={errors.schedule ? ids.nextError : undefined}
                        className={fieldCls(true, errors.schedule)}
                      />
                      <FieldError id={ids.nextError} message={errors.schedule} />
                      {!initialNextInput && !effectiveLocked && (
                        <p className="mt-1.5 text-xs text-on-surface-variant dark:text-night-400">
                          This listing is stopped. Leave this empty to keep it stopped, or pick a
                          date at least 24 hours ahead.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="mt-5 p-4 bg-surface-container-low dark:bg-night-800 rounded-xl flex items-start gap-3">
                <Star className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 fill-amber-400" />
                <p className="text-xs text-on-surface-variant dark:text-night-400 leading-relaxed">
                  You keep{" "}
                  <strong className="text-on-surface dark:text-night-100">
                    {HOST_SHARE_PERCENT_LABEL}
                  </strong>{" "}
                  of each booking. Endebeto's {PLATFORM_FEE_PERCENT_LABEL} platform commission is
                  automatically deducted.
                </p>
              </div>
            </section>

            {/* ─ Gallery ─ */}
            <section className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700">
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
                    setNewCoverFile(f);
                    setExistingCover(null);
                    clearError("coverFile");
                  }}
                  onRemove={() => {
                    setNewCoverFile(null);
                    setExistingCover(null);
                  }}
                />

                <GalleryField
                  items={galleryItems}
                  onAdd={(f) =>
                    setNewGalleryFiles((p) =>
                      existingImages.length + p.length < MAX_GALLERY_PHOTOS ? [...p, f] : p,
                    )
                  }
                  onRemove={removeGalleryItem}
                />
              </div>
            </section>

            {/* ─ Location ─ */}
            <section className="bg-white dark:bg-night-900 rounded-2xl p-6 md:p-10 shadow-sm border border-outline-variant/10 dark:border-night-700">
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
                    className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Location Name <span className="text-error">*</span>
                    {effectiveLocked && (
                      <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                    )}
                  </label>
                  <input
                    id={ids.location}
                    type="text"
                    placeholder="e.g. Tomoca Coffee Roasters, Piazza — Addis Ababa"
                    value={form.location}
                    onChange={bind("location")}
                    disabled={effectiveLocked}
                    aria-invalid={errors.location ? true : undefined}
                    className={fieldCls(true, errors.location)}
                  />
                  <FieldError message={errors.location} />
                </div>

                <div>
                  <label
                    htmlFor={ids.address}
                    className="flex items-center gap-1.5 text-sm font-bold text-on-surface dark:text-night-100 mb-2"
                  >
                    Street Address
                    {effectiveLocked && (
                      <Lock className="h-3 w-3 text-amber-500" aria-label="Locked" />
                    )}
                  </label>
                  <textarea
                    id={ids.address}
                    rows={2}
                    placeholder="Woreda 01, House Number 42, Addis Ababa"
                    value={form.address}
                    onChange={bind("address")}
                    disabled={effectiveLocked}
                    className={`${fieldCls(true)} resize-none`}
                  />
                </div>

                {!effectiveLocked && (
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
                      Search for your meetup spot or tap the map to drop a pin.
                      We use those coordinates (not just the text above) to
                      place your listing on the map and set the city guests can
                      search by.
                    </p>
                  </div>
                )}

                <LocationPicker
                  initialLat={pin?.lat ?? experience.latitude}
                  initialLng={pin?.lng ?? experience.longitude}
                  disabled={effectiveLocked}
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

            {/* ─ Actions ─ */}
            <div className="flex items-center justify-between pt-2 pb-8 gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => navigate("/host/experiences")}
                className="px-6 py-3 rounded-xl text-primary dark:text-mint-400 font-bold hover:bg-surface dark:hover:bg-night-800 transition-colors flex items-center gap-2 text-sm"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Cancel
              </button>

              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-8 py-3 border border-outline-variant/40 dark:border-night-600 text-on-surface dark:text-night-100 rounded-xl font-bold hover:bg-surface dark:hover:bg-night-800 transition-colors flex items-center gap-2 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Saving…
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-5 w-5" aria-hidden />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* ── RIGHT: sticky sidebar ── */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-6">
            {/* Lock / suspension status card */}
            {effectiveLocked ? (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-700/40 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-800/40 flex items-center justify-center">
                    <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden />
                  </div>
                  <h3 className="text-sm font-headline font-bold text-amber-700 dark:text-amber-300">
                    Partial Edit Mode
                  </h3>
                </div>
                <p className="text-xs text-amber-600/80 dark:text-amber-400/80 leading-relaxed">
                  Guests have already booked this experience. Title, price,
                  capacity, date, location, and duration are locked to protect
                  their booking.
                </p>
                <div className="mt-4 space-y-1.5">
                  {["Description", "Photos"].map((f) => (
                    <div
                      key={f}
                      className="flex items-center gap-2 text-xs text-emerald-600 dark:text-mint-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {f} — editable
                    </div>
                  ))}
                </div>
              </div>
            ) : suspended ? (
              <div className="bg-red-50 dark:bg-red-950/25 border border-red-200/60 dark:border-red-800/40 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
                    <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" aria-hidden />
                  </div>
                  <h3 className="text-sm font-headline font-bold text-red-800 dark:text-red-300">
                    Full edit (suspended)
                  </h3>
                </div>
                <p className="text-xs text-red-700/90 dark:text-red-400/90 leading-relaxed">
                  The listing is hidden from the catalog. You can change any
                  field to address the platform request. Existing guest bookings
                  still apply—be careful changing date, price, or capacity.
                </p>
              </div>
            ) : (
              <div className="bg-primary-container dark:bg-primary-container text-white rounded-2xl p-8 shadow-xl relative overflow-hidden">
                <div
                  className="absolute top-0 right-0 -mr-8 -mt-8 w-40 h-40 rounded-full blur-3xl pointer-events-none"
                  style={{ background: "rgba(6,78,59,0.6)" }}
                />
                <div className="relative z-10">
                  <h3 className="text-xl font-headline font-bold mb-4">
                    Edit Tips
                  </h3>
                  <p className="text-white/80 text-sm leading-relaxed mb-6">
                    All fields are editable now. Once guests start booking,
                    sensitive fields like price and date will be locked to
                    protect their experience.
                  </p>
                  <div className="flex items-center gap-2 text-[#ffddb8]">
                    <Star className="h-4 w-4 fill-[#ffddb8]" aria-hidden />
                    <span className="text-xs font-bold uppercase tracking-widest">
                      Full Edit Access
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Form progress */}
            <div className="bg-white dark:bg-night-900 rounded-2xl p-6 border border-outline-variant/10 dark:border-night-700 shadow-sm">
              <h3 className="text-sm font-headline font-bold text-on-surface dark:text-night-100 uppercase tracking-widest mb-4">
                Form Progress
              </h3>
              <div className="space-y-2.5">
                {[
                  { label: "Basic Information", done: infoFilled },
                  { label: "Schedule & Pricing", done: scheduleFilled },
                  { label: "Cover Photo", done: mediaFilled },
                  { label: "Location", done: locationFilled },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 text-primary dark:text-mint-400 shrink-0" aria-hidden />
                    ) : (
                      <Circle className="h-4 w-4 text-outline-variant dark:text-night-600 shrink-0" aria-hidden />
                    )}
                    <span
                      className={`text-sm ${item.done ? "text-on-surface dark:text-night-100 font-medium" : "text-on-surface-variant dark:text-night-400"}`}
                    >
                      {item.label}
                    </span>
                  </div>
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
                Our curator support team is available 24/7 to help you update
                your listing.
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
