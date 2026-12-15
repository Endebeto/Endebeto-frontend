import { CheckCircle2 } from "lucide-react";
import { EXPERIENCE_FORM_STEPS } from "@/lib/experienceForm";

/** Step indicator at the top of the host create / edit forms. */
export function ExperienceFormSteps({ stepStatus }: { stepStatus: ReadonlyArray<boolean> }) {
  return (
    <div className="relative w-full">
      <div className="absolute top-5 left-0 right-0 h-0.5 bg-surface-container-high dark:bg-night-700" aria-hidden />
      <ol className="relative flex items-center justify-between w-full" aria-label="Form progress">
      {EXPERIENCE_FORM_STEPS.map((label, i) => {
        const done = stepStatus[i];
        const active = !done && stepStatus.slice(0, i).every(Boolean);
        return (
          <li
            key={label}
            className="flex flex-col items-center gap-2 bg-surface dark:bg-night-950 px-2 relative z-10"
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-headline font-bold text-sm shadow-sm transition-all ${
                done
                  ? "bg-primary text-white shadow-primary/30"
                  : active
                    ? "bg-primary text-white shadow-primary/20"
                    : "bg-surface-container-highest dark:bg-night-700 text-on-surface-variant dark:text-night-400"
              }`}
              aria-hidden
            >
              {done ? <CheckCircle2 className="h-5 w-5" /> : i + 1}
            </div>
            <span
              className={`text-[10px] font-bold uppercase tracking-widest ${
                done || active
                  ? "text-primary dark:text-mint-400"
                  : "text-on-surface-variant dark:text-night-500"
              }`}
            >
              {label}
              <span className="sr-only">{done ? " (complete)" : ""}</span>
            </span>
          </li>
        );
      })}
      </ol>
    </div>
  );
}
