import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Upload,
  X,
  User,
  Briefcase,
  Camera,
  Globe,
  AlertCircle,
  Heart,
  DollarSign,
  ShieldCheck,
  Leaf,
  Star,
  Loader2,
  ClipboardCheck,
  Pencil,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { toast } from "sonner";
import { hostApplicationsService } from "@/services/hostApplications.service";
import { useAuth } from "@/context/AuthContext";
import { getFriendlyErrorMessage } from "@/lib/errors";
import { HOST_EXPERIENCE_CATEGORY_OPTIONS } from "@/lib/hostExperienceCategories";
import { ACCEPTED_IMAGE_ACCEPT, validateImageFile } from "@/lib/experienceForm";
import { HOST_SHARE_PERCENT_LABEL } from "@/lib/platformFee";
import { isAxiosError } from "axios";

/* ─── types ──────────────────────────────────────────── */
interface Step1 {
  fullName: string;
  phoneNumber: string;
  cityRegion: string;
  fullAddress: string;
  languagesSpoken: string[];
  aboutYou: string;
}
interface Step2 {
  experienceTypes: string[];
  specialties: string[];
  previousExperience: string;
}

type SlotState =
  | { status: "idle" }
  | { status: "uploading" }
  | { status: "done"; url: string }
  | { status: "error"; msg: string };
interface Step3 {
  nationalIdFront: SlotState;
  nationalIdBack: SlotState;
  personalPhoto: SlotState;
}

/* ─── options ────────────────────────────────────────── */
const LANGUAGES = [
  "Amharic",
  "English",
  "Oromiffa",
  "Tigrinya",
  "French",
  "Arabic",
  "Other",
];
const EXPERIENCE_TYPES = [...HOST_EXPERIENCE_CATEGORY_OPTIONS];
const SPECIALTIES = [
  "Solo Travelers",
  "Families",
  "Group Tours",
  "Luxury",
  "Budget-Friendly",
  "Senior-Friendly",
  "Accessibility-Focused",
  "Photography Spots",
  "Off-the-Beaten-Path",
  "Local Cuisine",
  "Storytelling",
  "Night Tours",
];

const STEPS = [
  { label: "About You", short: "Personal Info", icon: User },
  { label: "Your Expertise", short: "Experience Details", icon: Briefcase },
  { label: "Verification", short: "Media & Documents", icon: Camera },
  { label: "Review & Submit", short: "Review", icon: ClipboardCheck },
];

/* ─── Right-panel content per step ───────────────────── */
const SIDE_CONTENT = [
  {
    heading: "Why Host With Endebeto?",
    benefits: [
      {
        icon: Heart,
        title: "Preserve Heritage",
        desc: "Transform your cultural knowledge into sustainable income while safeguarding traditions for tomorrow.",
      },
      {
        icon: DollarSign,
        title: "Empowering Revenue",
        desc: `Retain ${HOST_SHARE_PERCENT_LABEL} of your earnings. Our modest commission is reinvested entirely into platform and community support.`,
      },
      {
        icon: ShieldCheck,
        title: "Peace of Mind",
        desc: "Host with confidence. Every guest is verified, and our comprehensive Host Guarantee protects your peace of mind.",
      },
    ],
    insight: {
      label: "Cultural Insight",
      quote:
        "To host is to open a door not just to your home, but to your history.",
    },
  },
  {
    heading: "The Art of Hosting",
    benefits: [
      {
        icon: Star,
        title: "Authentic Perspectives",
        desc: "Travelers seek the unwritten. They book to experience Ethiopia through your personal lens, not a brochure.",
      },
      {
        icon: Leaf,
        title: "Living Stories",
        desc: "The most memorable hosts don't just guide; they weave narratives that breathe life into ancient landscapes.",
      },
      {
        icon: Globe,
        title: "Bridge Worlds",
        desc: "Embrace the multilingual advantage. Hosts fluent in multiple languages naturally invite more global connections.",
      },
    ],
    insight: {
      label: "Curator Tip",
      quote:
        "Rich visual storytelling matters. Listings with diverse, high-quality images see significantly higher engagement.",
    },
  },
  {
    heading: "Secure & Seamless",
    benefits: [
      {
        icon: ShieldCheck,
        title: "Uncompromising Privacy",
        desc: "Your sensitive documents are securely encrypted and strictly utilized solely for identity verification.",
      },
      {
        icon: Heart,
        title: "Dedicated Review",
        desc: "Our curation team respectfully reviews every application within 48 hours, keeping you informed at every step.",
      },
      {
        icon: Star,
        title: "Master Curator Path",
        desc: "Excellence is rewarded. Top hosts unlock premium visibility and exclusive support through our Master Curator program.",
      },
    ],
    insight: {
      label: "Looking Ahead",
      quote:
        "Once approved, you are ready to craft your first experience and begin welcoming the world.",
    },
  },
  {
    heading: "Finalizing Your Chapter",
    benefits: [
      {
        icon: ClipboardCheck,
        title: "Precision Matters",
        desc: "Ensure every detail reflects your true intent. Accurate applications move swiftly through our curation process.",
      },
      {
        icon: ShieldCheck,
        title: "Identity Confirmed",
        desc: "Your foundational documents are securely locked in. You are one step away from joining the community.",
      },
      {
        icon: Heart,
        title: "Ready for the World",
        desc: "Comprehensive, deeply personal profiles have the highest resonance with our editorial team.",
      },
    ],
    insight: {
      label: "The Next Step",
      quote:
        "Submit with confidence. Our team will reach out within 48 hours to welcome you aboard.",
    },
  },
];

/* ─── shared input classes ───────────────────────────── */
const inputCls =
  "w-full px-4 py-3 rounded-xl border border-outline-variant/35 dark:border-night-600 bg-white dark:bg-night-800 text-on-surface dark:text-night-100 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 placeholder:text-on-surface-variant/50 dark:placeholder:text-night-500 transition-all";
const labelCls =
  "block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-night-400 mb-1.5";

/* ─── TagPicker ──────────────────────────────────────── */
function TagPicker({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() =>
              onChange(
                active ? selected.filter((s) => s !== opt) : [...selected, opt],
              )
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150 ${
              active
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white dark:bg-night-800 text-on-surface-variant dark:text-night-300 border-outline-variant/40 dark:border-night-600 hover:border-primary/50 hover:text-primary dark:hover:text-mint-400"
            }`}
          >
            {active && <Check className="h-3 w-3 shrink-0" />}
            {opt}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Review step pieces (module level so they don't remount every render) ── */
function ReviewSection({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: number;
  onEdit: (step: number) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-outline-variant/15 dark:border-night-700 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 bg-surface-container-low/60 dark:bg-night-800/50 border-b border-outline-variant/10 dark:border-night-700">
        <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant dark:text-night-400">
          {title}
        </p>
        <button
          type="button"
          onClick={() => onEdit(step)}
          aria-label={`Edit ${title}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary dark:text-mint-400 hover:underline underline-offset-2 transition-colors"
        >
          <Pencil className="h-3 w-3" aria-hidden /> Edit
        </button>
      </div>
      <div className="px-5 py-4 space-y-2">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-3">
      <span className="text-[11px] font-semibold text-on-surface-variant dark:text-night-500 w-28 shrink-0 pt-0.5">
        {label}
      </span>
      <span className="text-sm text-on-surface dark:text-night-100 flex-1 leading-relaxed">
        {value}
      </span>
    </div>
  );
}

/* ─── ImageUploadBox ─────────────────────────────────── */
function ImageUploadBox({
  label,
  sublabel,
  slot,
  onPick,
  onRemove,
  square = false,
}: {
  label?: string;
  sublabel?: string;
  slot: SlotState;
  onPick: (f: File) => void;
  onRemove: () => void;
  square?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const aspectCls = square ? "aspect-square" : "aspect-[4/3]";

  const previewUrl = slot.status === "done" ? slot.url : null;
  const uploading = slot.status === "uploading";
  const hasError = slot.status === "error";

  return (
    <div>
      {label && <p className={labelCls}>{label}</p>}
      {sublabel && (
        <p className="text-[11px] text-on-surface-variant dark:text-night-400 mb-2">
          {sublabel}
        </p>
      )}

      {previewUrl ? (
        <div
          className={`relative rounded-xl overflow-hidden border-2 border-primary/40 dark:border-mint-400/40 ${aspectCls}`}
        >
          <img src={previewUrl} alt="" className="w-full h-full object-cover" />
          {/* Uploaded badge */}
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-emerald-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            <Check className="h-2.5 w-2.5" /> Uploaded
          </span>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${label ?? "photo"}`}
            className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1.5 hover:bg-black/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-3 w-3" aria-hidden />
          </button>
        </div>
      ) : uploading ? (
        <div
          className={`w-full rounded-xl border-2 border-primary/40 dark:border-mint-400/40 bg-primary/[0.03] dark:bg-mint-400/10 flex flex-col items-center justify-center gap-2 text-primary dark:text-mint-400 ${aspectCls}`}
        >
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-[11px] font-semibold">Uploading…</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className={`w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
            hasError
              ? "border-error/60 bg-error/5 dark:bg-red-900/10 text-error dark:text-red-400"
              : "border-outline-variant/40 dark:border-night-600 text-on-surface-variant dark:text-night-500 hover:border-primary/50 hover:bg-primary/[0.03] dark:hover:bg-mint-400/10"
          } ${aspectCls}`}
        >
          <Upload className="h-5 w-5 opacity-50" />
          <span className="text-[11px] font-semibold">
            {hasError ? "Retry upload" : "Click to upload"}
          </span>
          {hasError && (
            <span className="text-[10px] px-2 text-center leading-tight opacity-80">
              {(slot as { status: "error"; msg: string }).msg}
            </span>
          )}
        </button>
      )}

      <input
        ref={ref}
        type="file"
        accept={ACCEPTED_IMAGE_ACCEPT}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          // Reset so picking the same file again (e.g. after removing it) fires.
          e.target.value = "";
          if (!f) return;
          // U-M5: same limits as the backend (images only, 5 MB).
          const problem = validateImageFile(f);
          if (problem) {
            toast.error(problem);
            return;
          }
          onPick(f);
        }}
      />
    </div>
  );
}

/* ─── main component ─────────────────────────────────── */
export default function HostApply() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);
  /** Loading the existing application failed with something other than 404. */
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [step1, setStep1] = useState<Step1>({
    fullName: "",
    phoneNumber: "",
    cityRegion: "",
    fullAddress: "",
    languagesSpoken: [],
    aboutYou: "",
  });
  const [step2, setStep2] = useState<Step2>({
    experienceTypes: [],
    specialties: [],
    previousExperience: "",
  });
  const IDLE: SlotState = { status: "idle" };
  const [step3, setStep3] = useState<Step3>({
    nationalIdFront: IDLE,
    nationalIdBack: IDLE,
    personalPhoto: IDLE,
  });

  const step1Valid =
    step1.fullName.trim() &&
    step1.phoneNumber.trim() &&
    step1.cityRegion.trim() &&
    step1.languagesSpoken.length > 0 &&
    step1.aboutYou.trim().length >= 30;
  const step2Valid =
    step2.experienceTypes.length > 0 && step2.specialties.length > 0;
  const step3Valid =
    step3.nationalIdFront.status === "done" &&
    step3.nationalIdBack.status === "done" &&
    step3.personalPhoto.status === "done";
  const step3Uploading =
    step3.nationalIdFront.status === "uploading" ||
    step3.nationalIdBack.status === "uploading" ||
    step3.personalPhoto.status === "uploading";
  const step4Valid = step1Valid && step2Valid && step3Valid; // all sections complete
  const canAdvance = [step1Valid, step2Valid, step3Valid, step4Valid][
    currentStep
  ];

  const toggleLang = (lang: string) =>
    setStep1((p) => ({
      ...p,
      languagesSpoken: p.languagesSpoken.includes(lang)
        ? p.languagesSpoken.filter((l) => l !== lang)
        : [...p.languagesSpoken, lang],
    }));

  /* ── helper: upload a single file slot ── */
  type SingleSlotKey = "nationalIdFront" | "nationalIdBack" | "personalPhoto";

  const uploadSlot = async (field: SingleSlotKey, file: File) => {
    setStep3((p) => ({ ...p, [field]: { status: "uploading" } }));
    try {
      const res = await hostApplicationsService.uploadSingleFile(field, file);
      const url = res.data.data.media?.[field] as string | undefined;
      if (!url) throw new Error("URL not returned");
      setStep3((p) => ({ ...p, [field]: { status: "done", url } }));
    } catch (err: unknown) {
      const msg = getFriendlyErrorMessage(err, "Upload failed");
      setStep3((p) => ({ ...p, [field]: { status: "error", msg } }));
      toast.error(`${field}: ${msg}`);
    }
  };

  /* ── on mount: check for existing application ── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadError(null);
      try {
        const res = await hostApplicationsService.getMyApplication();
        const app = res.data.data.application;
        if (cancelled) return;
        if (!app) {
          setCheckingExisting(false);
          return;
        }

        const { status } = app;
        if (
          status === "submitted" ||
          status === "pending" ||
          status === "approved"
        ) {
          navigate("/host/application-status", { replace: true });
          return;
        }

        // draft or rejected → allow apply; pre-fill from saved draft
        if (status === "draft" && app.personalInfo) {
          setStep1({
            fullName: app.personalInfo.fullName ?? "",
            phoneNumber: app.personalInfo.phoneNumber ?? "",
            cityRegion: app.personalInfo.cityRegion ?? "",
            fullAddress: app.personalInfo.fullAddress ?? "",
            languagesSpoken: app.personalInfo.languagesSpoken ?? [],
            aboutYou: app.personalInfo.aboutYou ?? "",
          });
        }
        if (status === "draft" && app.experienceDetails) {
          setStep2({
            experienceTypes: app.experienceDetails.experienceTypes ?? [],
            specialties: app.experienceDetails.specialties ?? [],
            previousExperience: app.experienceDetails.previousExperience ?? "",
          });
        }
        // Restore already-uploaded media URLs from the saved draft
        if (status === "draft" && app.media) {
          const m = app.media;
          setStep3((p) => ({
            ...p,
            nationalIdFront: m.nationalIdFront
              ? { status: "done", url: m.nationalIdFront }
              : p.nationalIdFront,
            nationalIdBack: m.nationalIdBack
              ? { status: "done", url: m.nationalIdBack }
              : p.nationalIdBack,
            personalPhoto: m.personalPhoto
              ? { status: "done", url: m.personalPhoto }
              : p.personalPhoto,
          }));
        }
      } catch (err: unknown) {
        // Only a 404 means "no application yet". Anything else (5xx, network)
        // must not show a blank form to someone who may already have applied.
        const status = isAxiosError(err) ? err.response?.status : undefined;
        if (!cancelled && status !== 404) {
          setLoadError(
            getFriendlyErrorMessage(err, "We couldn't check your existing application."),
          );
        }
      } finally {
        if (!cancelled) setCheckingExisting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, loadAttempt]);

  /* ── step advance with API call ── */
  const handleNext = async () => {
    if (!canAdvance) return;
    setSubmitting(true);
    try {
      if (currentStep === 0) {
        await hostApplicationsService.start({
          fullName: step1.fullName,
          email: user?.email,
          phoneNumber: step1.phoneNumber,
          cityRegion: step1.cityRegion,
          fullAddress: step1.fullAddress,
          languagesSpoken: step1.languagesSpoken,
          aboutYou: step1.aboutYou,
        });
      } else if (currentStep === 1) {
        await hostApplicationsService.updateExperienceDetails({
          experienceTypes: step2.experienceTypes,
          specialties: step2.specialties,
          previousExperience: step2.previousExperience,
        });
      }
      setCurrentStep((p) => p + 1);
    } catch (err: unknown) {
      toast.error(
        getFriendlyErrorMessage(err, "Failed to save. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ── final submit — all files are already saved, just finalize ── */
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await hostApplicationsService.submit();
      toast.success(
        "Application submitted! We'll be in touch within 48 hours.",
      );
      navigate("/host/application-status");
    } catch (err: unknown) {
      toast.error(
        getFriendlyErrorMessage(err, "Submission failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ── renderStep4: review summary ── */
  const renderStep4 = () => {
    const doneSingle = (s: SlotState) => (s.status === "done" ? s : null);

    return (
      <div className="space-y-5">
        {/* Personal Info */}
        <ReviewSection title="Personal Info" step={0} onEdit={setCurrentStep}>
          <ReviewRow label="Full Name" value={step1.fullName} />
          <ReviewRow label="Phone" value={step1.phoneNumber} />
          <ReviewRow label="City/Region" value={step1.cityRegion} />
          {step1.fullAddress && (
            <ReviewRow label="Address" value={step1.fullAddress} />
          )}
          {step1.languagesSpoken.length > 0 && (
            <div className="flex gap-3">
              <span className="text-[11px] font-semibold text-on-surface-variant dark:text-night-500 w-28 shrink-0 pt-1">
                Languages
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {step1.languagesSpoken.map((l) => (
                  <span
                    key={l}
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 dark:bg-mint-400/15 text-primary dark:text-mint-400"
                  >
                    {l}
                  </span>
                ))}
              </div>
            </div>
          )}
          {step1.aboutYou && (
            <div className="flex gap-3">
              <span className="text-[11px] font-semibold text-on-surface-variant dark:text-night-500 w-28 shrink-0 pt-0.5">
                Your Story
              </span>
              <p className="text-sm text-on-surface dark:text-night-100 flex-1 leading-relaxed line-clamp-4">
                {step1.aboutYou}
              </p>
            </div>
          )}
        </ReviewSection>

        {/* Experience Details */}
        <ReviewSection title="Your Expertise" step={1} onEdit={setCurrentStep}>
          {step2.experienceTypes.length > 0 && (
            <div className="flex gap-3">
              <span className="text-[11px] font-semibold text-on-surface-variant dark:text-night-500 w-28 shrink-0 pt-1">
                Experience Types
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {step2.experienceTypes.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 dark:bg-mint-400/15 text-primary dark:text-mint-400"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          {step2.specialties.length > 0 && (
            <div className="flex gap-3">
              <span className="text-[11px] font-semibold text-on-surface-variant dark:text-night-500 w-28 shrink-0 pt-1">
                Specialties
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {step2.specialties.map((s) => (
                  <span
                    key={s}
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-night-800 text-on-surface-variant dark:text-night-300 border border-outline-variant/20 dark:border-night-600"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {step2.previousExperience && (
            <div className="flex gap-3">
              <span className="text-[11px] font-semibold text-on-surface-variant dark:text-night-500 w-28 shrink-0 pt-0.5">
                Background
              </span>
              <p className="text-sm text-on-surface dark:text-night-100 flex-1 leading-relaxed line-clamp-3">
                {step2.previousExperience}
              </p>
            </div>
          )}
        </ReviewSection>

        {/* Documents & Media */}
        <ReviewSection title="Documents & Media" step={2} onEdit={setCurrentStep}>
          <div className="grid grid-cols-2 gap-3 mb-3">
            {[
              { label: "ID Front", slot: doneSingle(step3.nationalIdFront) },
              { label: "ID Back", slot: doneSingle(step3.nationalIdBack) },
              { label: "Your Photo", slot: doneSingle(step3.personalPhoto) },
            ].map(({ label, slot }) => (
              <div key={label}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant dark:text-night-500 mb-1.5">
                  {label}
                </p>
                {slot ? (
                  <div className="relative rounded-lg overflow-hidden aspect-[4/3] border border-primary/30 dark:border-mint-500/30">
                    <img
                      src={slot.url}
                      alt={label}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 bg-emerald-600/85 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                      <Check className="h-2 w-2" /> Uploaded
                    </span>
                  </div>
                ) : (
                  <div className="aspect-[4/3] rounded-lg bg-surface-container dark:bg-night-800 border border-outline-variant/20 dark:border-night-700 flex items-center justify-center">
                    <span className="text-[11px] text-error font-semibold">
                      Missing
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </ReviewSection>

        {/* Declaration */}
        <div className="flex items-start gap-3 p-4 bg-emerald-50 dark:bg-mint-900/20 border border-emerald-200/60 dark:border-mint-800/40 rounded-xl">
          <Check className="h-4 w-4 text-emerald-600 dark:text-mint-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-700 dark:text-mint-400 leading-relaxed">
            By submitting you confirm that all information is accurate and you
            agree to our{" "}
            <span className="font-semibold">Host Terms & Conditions</span>.
          </p>
        </div>
      </div>
    );
  };

  const side = SIDE_CONTENT[currentStep];

  if (checkingExisting) {
    return (
      <div className="min-h-screen bg-surface-container-low dark:bg-night-950 font-body flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-surface-container-low dark:bg-night-950 font-body flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full bg-white dark:bg-night-900 rounded-2xl border border-outline-variant/15 dark:border-night-700 p-8 text-center shadow-sm"
        >
          <AlertCircle className="h-8 w-8 text-error mx-auto mb-3" aria-hidden />
          <h1 className="font-headline font-bold text-lg text-on-surface dark:text-night-100 mb-2">
            Couldn&apos;t load your application
          </h1>
          <p className="text-sm text-on-surface-variant dark:text-night-400 mb-6">
            {loadError} Please try again in a moment.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                setCheckingExisting(true);
                setLoadAttempt((n) => n + 1);
              }}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90"
            >
              Try again
            </button>
            <Link
              to="/host/application-status"
              className="px-5 py-2.5 rounded-xl border border-outline-variant/40 dark:border-night-600 text-sm font-semibold text-on-surface dark:text-night-100 hover:bg-surface-container-low dark:hover:bg-night-800"
            >
              View application status
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── step renders ── */
  const renderStep1 = () => (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>
            Legal Full Name <span className="text-error normal-case">*</span>
          </label>
          <input
            type="text"
            placeholder="As it appears on your ID"
            value={step1.fullName}
            onChange={(e) =>
              setStep1((p) => ({ ...p, fullName: e.target.value }))
            }
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>
            Phone Number <span className="text-error normal-case">*</span>
          </label>
          <input
            type="tel"
            placeholder="+251 9XX XXX XXXX"
            value={step1.phoneNumber}
            onChange={(e) =>
              setStep1((p) => ({ ...p, phoneNumber: e.target.value }))
            }
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>
            City / Region <span className="text-error normal-case">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Lalibela, Amhara"
            value={step1.cityRegion}
            onChange={(e) =>
              setStep1((p) => ({ ...p, cityRegion: e.target.value }))
            }
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Full Address</label>
          <input
            type="text"
            placeholder="Street, Kebele, Woreda"
            value={step1.fullAddress}
            onChange={(e) =>
              setStep1((p) => ({ ...p, fullAddress: e.target.value }))
            }
            className={inputCls}
          />
        </div>
      </div>

      {/* Languages */}
      <div>
        <label className={labelCls}>
          Languages Spoken <span className="text-error normal-case">*</span>
        </label>
        <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-outline-variant/35 dark:border-night-600 bg-white dark:bg-night-800 min-h-[48px]">
          {step1.languagesSpoken.map((lang) => (
            <span
              key={lang}
              className="inline-flex items-center gap-1 bg-primary/10 dark:bg-mint-400/15 text-primary dark:text-mint-400 text-xs font-semibold px-2.5 py-1 rounded-full"
            >
              {lang}
              <button
                type="button"
                onClick={() => toggleLang(lang)}
                className="hover:text-error transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            type="text"
            placeholder={
              step1.languagesSpoken.length === 0
                ? "e.g. Amharic, English, Oromiffa…"
                : "Add more…"
            }
            className="flex-1 min-w-[120px] text-sm outline-none bg-transparent text-on-surface dark:text-night-100 placeholder:text-on-surface-variant/50 dark:placeholder:text-night-500"
            onKeyDown={(e) => {
              const val = (e.target as HTMLInputElement).value.trim();
              if ((e.key === "Enter" || e.key === ",") && val) {
                e.preventDefault();
                const lower = val.toLowerCase();
                const alias =
                  lower === "oromo" ||
                  lower === "afan oromo" ||
                  lower === "afaan oromoo"
                    ? "Oromiffa"
                    : null;
                const match =
                  alias ??
                  LANGUAGES.find((l) => l.toLowerCase() === lower) ??
                  "Other";
                if (!step1.languagesSpoken.includes(match)) toggleLang(match);
                (e.target as HTMLInputElement).value = "";
              }
            }}
          />
        </div>
        {/* language pill shortcuts */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {LANGUAGES.filter((l) => !step1.languagesSpoken.includes(l)).map(
            (lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => toggleLang(lang)}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full border border-outline-variant/30 dark:border-night-600 text-on-surface-variant dark:text-night-400 hover:border-primary/50 hover:text-primary dark:hover:text-mint-400 transition-colors"
              >
                + {lang}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Bio */}
      <div>
        <label className={labelCls}>
          Your Story (Bio) <span className="text-error normal-case">*</span>
        </label>
        <p className="text-[11px] text-on-surface-variant dark:text-night-400 mb-2">
          Describe your connection to Ethiopian heritage and why you want to
          share it.
        </p>
        <textarea
          rows={5}
          placeholder="I have been roasting coffee in the Sidamo region for twenty years…"
          value={step1.aboutYou}
          onChange={(e) =>
            setStep1((p) => ({ ...p, aboutYou: e.target.value }))
          }
          className={`${inputCls} resize-none`}
        />
        <div className="flex justify-between mt-1.5">
          <p
            className={`flex items-center gap-1 text-[11px] ${step1.aboutYou.length >= 30 ? "text-primary dark:text-mint-400" : "text-on-surface-variant dark:text-night-500"}`}
          >
            {step1.aboutYou.length >= 30 ? (
              <>
                <Check
                  className="h-3 w-3 shrink-0"
                  strokeWidth={2.5}
                  aria-hidden
                />
                <span>Minimum reached</span>
              </>
            ) : (
              <span>{30 - step1.aboutYou.length} more characters needed</span>
            )}
          </p>
          <p className="text-[11px] text-on-surface-variant dark:text-night-500">
            {step1.aboutYou.length} chars
          </p>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-7">
      <div>
        <label className={labelCls}>
          Experience Types <span className="text-error normal-case">*</span>
        </label>
        <p className="text-xs text-on-surface-variant dark:text-night-400 mb-3">
          What kinds of experiences will you host? Select all that apply.
        </p>
        <TagPicker
          options={EXPERIENCE_TYPES}
          selected={step2.experienceTypes}
          onChange={(v) => setStep2((p) => ({ ...p, experienceTypes: v }))}
        />
        {step2.experienceTypes.length > 0 && (
          <p className="text-[11px] text-primary dark:text-mint-400 mt-2 font-semibold">
            {step2.experienceTypes.length} selected
          </p>
        )}
      </div>

      <div>
        <label className={labelCls}>
          Specialties <span className="text-error normal-case">*</span>
        </label>
        <p className="text-xs text-on-surface-variant dark:text-night-400 mb-3">
          Who do you specialise in hosting, or what sets you apart?
        </p>
        <TagPicker
          options={SPECIALTIES}
          selected={step2.specialties}
          onChange={(v) => setStep2((p) => ({ ...p, specialties: v }))}
        />
        {step2.specialties.length > 0 && (
          <p className="text-[11px] text-primary dark:text-mint-400 mt-2 font-semibold">
            {step2.specialties.length} selected
          </p>
        )}
      </div>

      <div>
        <label className={labelCls}>
          Previous Experience{" "}
          <span className="font-normal normal-case text-on-surface-variant dark:text-night-500">
            (optional)
          </span>
        </label>
        <textarea
          rows={4}
          placeholder="Describe any guiding, hosting, or tourism background you have…"
          value={step2.previousExperience}
          onChange={(e) =>
            setStep2((p) => ({ ...p, previousExperience: e.target.value }))
          }
          className={`${inputCls} resize-none`}
        />
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-7">
      <div className="flex items-start gap-3 p-4 bg-primary/8 dark:bg-mint-400/10 border border-primary/20 dark:border-mint-400/30 rounded-xl">
        <AlertCircle className="h-4 w-4 text-primary dark:text-mint-400 shrink-0 mt-0.5" />
        <p className="text-xs text-primary/80 dark:text-mint-400 leading-relaxed">
          Each file is uploaded immediately when you select it — no waiting at
          submission. Documents are encrypted and only used for identity
          verification.
        </p>
      </div>

      <div>
        <label className={labelCls}>
          National ID / Passport{" "}
          <span className="text-error normal-case">*</span>
        </label>
        <p className="text-xs text-on-surface-variant dark:text-night-400 mb-4">
          Upload both sides of your Ethiopian National ID or Passport.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <ImageUploadBox
            label="Front Side"
            slot={step3.nationalIdFront}
            onPick={(f) => uploadSlot("nationalIdFront", f)}
            onRemove={() => setStep3((p) => ({ ...p, nationalIdFront: IDLE }))}
          />
          <ImageUploadBox
            label="Back Side"
            slot={step3.nationalIdBack}
            onPick={(f) => uploadSlot("nationalIdBack", f)}
            onRemove={() => setStep3((p) => ({ ...p, nationalIdBack: IDLE }))}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>
          Profile Photo <span className="text-error normal-case">*</span>
        </label>
        <p className="text-xs text-on-surface-variant dark:text-night-400 mb-4">
          A clear, recent headshot. This appears on your public host profile.
        </p>
        <div className="max-w-[200px]">
          <ImageUploadBox
            label=""
            slot={step3.personalPhoto}
            square
            onPick={(f) => uploadSlot("personalPhoto", f)}
            onRemove={() => setStep3((p) => ({ ...p, personalPhoto: IDLE }))}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-container-low dark:bg-night-950 font-body">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 pt-20 pb-16">
        {/* Back link */}
        <Link
          to="/become-host"
          className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant dark:text-night-400 hover:text-primary dark:hover:text-mint-400 mb-8 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Host Overview
        </Link>

        {/* Page title */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary dark:text-mint-400 mb-1">
            Host Application
          </p>
          <h1 className="font-headline font-extrabold text-2xl md:text-3xl text-on-surface dark:text-night-100">
            {STEPS[currentStep].label}
          </h1>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 mb-8">
          {STEPS.map((s, i) => {
            const done = i < currentStep;
            const active = i === currentStep;
            return (
              <div
                key={s.label}
                className="flex items-center flex-1 last:flex-none"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-300 ${
                      done
                        ? "bg-primary border-primary text-white"
                        : active
                          ? "bg-white dark:bg-night-900 border-primary text-primary shadow-sm shadow-primary/20"
                          : "bg-white dark:bg-night-800 border-outline-variant/30 dark:border-night-600 text-on-surface-variant dark:text-night-500"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </div>
                  <span
                    className={`text-xs font-semibold hidden sm:block whitespace-nowrap ${
                      active
                        ? "text-on-surface dark:text-night-100"
                        : done
                          ? "text-primary/70 dark:text-mint-400/70"
                          : "text-on-surface-variant dark:text-night-500"
                    }`}
                  >
                    {s.short}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-3 transition-colors duration-500 ${done ? "bg-primary" : "bg-outline-variant/25 dark:bg-night-700"}`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* ── Left: form card ── */}
          <div className="bg-white dark:bg-night-900 rounded-2xl border border-outline-variant/15 dark:border-night-800 shadow-sm overflow-hidden">
            {/* card header */}
            <div className="px-6 md:px-8 pt-7 pb-5 border-b border-outline-variant/10 dark:border-night-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {(() => {
                    const Icon = STEPS[currentStep].icon;
                    return (
                      <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-mint-400/15 flex items-center justify-center">
                        <Icon className="h-4 w-4 text-primary dark:text-mint-400" />
                      </div>
                    );
                  })()}
                  <div>
                    <h2 className="font-headline font-bold text-base text-on-surface dark:text-night-100">
                      {STEPS[currentStep].label}
                    </h2>
                    <p className="text-[11px] text-on-surface-variant dark:text-night-400 mt-0.5">
                      Step {currentStep + 1} of {STEPS.length}
                    </p>
                  </div>
                </div>
                {/* mini progress */}
                <div className="flex gap-1.5">
                  {STEPS.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-500 ${i < currentStep ? "w-5 bg-primary" : i === currentStep ? "w-8 bg-primary" : "w-5 bg-outline-variant/25 dark:bg-night-700"}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* card body */}
            <div className="px-6 md:px-8 py-7">
              {currentStep === 0 && renderStep1()}
              {currentStep === 1 && renderStep2()}
              {currentStep === 2 && renderStep3()}
              {currentStep === 3 && renderStep4()}
            </div>

            {/* card footer / navigation */}
            <div className="px-6 md:px-8 py-5 border-t border-outline-variant/10 dark:border-night-800 bg-surface-container-low/40 dark:bg-night-800/30 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setCurrentStep((p) => p - 1)}
                disabled={currentStep === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/35 dark:border-night-600 text-on-surface dark:text-night-100 text-sm font-medium hover:bg-white dark:hover:bg-night-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                {currentStep === 0
                  ? "Back"
                  : `Back to ${STEPS[currentStep - 1].short}`}
              </button>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-on-surface-variant dark:text-night-500 hidden sm:block">
                  {currentStep === 3
                    ? "Review then submit"
                    : "Progress auto-saved"}
                </span>
                {currentStep < STEPS.length - 1 ? (
                  /* Steps 0-2: "Next" — steps 0 & 1 save via handleNext, step 2 just advances */
                  <button
                    type="button"
                    onClick={
                      currentStep === 2 ? () => setCurrentStep(3) : handleNext
                    }
                    disabled={
                      !canAdvance ||
                      submitting ||
                      (currentStep === 2 && step3Uploading)
                    }
                    className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md min-w-[140px] justify-center"
                  >
                    {currentStep === 2 && step3Uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Uploading…
                      </>
                    ) : submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      <>
                        Next: {STEPS[currentStep + 1].short}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                ) : (
                  /* Step 3 (Review): final submit */
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canAdvance || submitting}
                    className="inline-flex items-center gap-2 bg-primary text-white px-7 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md min-w-[170px] justify-center"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting…
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" />
                        Submit Application
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── Right: sticky benefit panel ── */}
          <div className="lg:sticky lg:top-20 space-y-4">
            {/* Benefits card */}
            <div className="bg-white dark:bg-night-900 rounded-2xl border border-outline-variant/15 dark:border-night-800 shadow-sm p-6">
              <h3 className="font-headline font-bold text-base text-on-surface dark:text-night-100 mb-5">
                {side.heading}
              </h3>
              <div className="space-y-5">
                {side.benefits.map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 dark:bg-mint-400/15 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="h-3.5 w-3.5 text-primary dark:text-mint-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-on-surface dark:text-night-100 leading-snug">
                        {title}
                      </p>
                      <p className="text-xs text-on-surface-variant dark:text-night-400 mt-0.5 leading-relaxed">
                        {desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Heritage insight card */}
            <div className="relative bg-primary dark:bg-primary-container rounded-2xl overflow-hidden p-6 shadow-lg">
              {/* decorative blob */}
              <div
                className="absolute -right-8 -top-8 w-36 h-36 rounded-full opacity-10 blur-2xl"
                style={{ background: "#ffddb8" }}
              />
              <div
                className="absolute -left-4 -bottom-4 w-20 h-20 rounded-full opacity-10 blur-xl"
                style={{ background: "#ffddb8" }}
              />
              <div className="relative z-10">
                <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-accent dark:text-amber-300 mb-3">
                  {side.insight.label}
                </span>
                <p className="text-white/90 text-sm leading-relaxed italic">
                  "{side.insight.quote}"
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
