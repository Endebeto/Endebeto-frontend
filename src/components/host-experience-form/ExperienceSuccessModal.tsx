import { useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useModalA11y } from "@/hooks/useModalA11y";
import { getHostModalContainer } from "./formStyles";

/**
 * U-H5 / U-M6: the result dialog shown after creating or editing a listing.
 * A real dialog: labelled title, focus trap, Escape calls `onClose`, and
 * focus returns to the trigger when it closes.
 */
export function ExperienceSuccessModal({
  title,
  tone = "success",
  onClose,
  children,
}: {
  title: string;
  /** "warning" when the listing saved but something after it failed. */
  tone?: "success" | "warning";
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useModalA11y<HTMLDivElement>({ onClose });
  const warning = tone === "warning";

  return createPortal(
    <div className="fixed inset-0 bg-primary/20 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="bg-white dark:bg-night-900 max-w-md w-full rounded-3xl p-8 text-center shadow-2xl border border-outline-variant/10 dark:border-night-700 outline-none"
      >
        <div
          className={
            warning
              ? "w-20 h-20 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-5"
              : "w-20 h-20 bg-secondary-container/50 dark:bg-mint-900/40 text-primary rounded-full flex items-center justify-center mx-auto mb-5"
          }
        >
          {warning ? (
            <AlertTriangle className="h-10 w-10 text-amber-600 dark:text-amber-400" aria-hidden />
          ) : (
            <CheckCircle2 className="h-10 w-10 text-primary dark:text-mint-400" aria-hidden />
          )}
        </div>
        <h2
          id={titleId}
          className="text-2xl font-headline font-extrabold text-primary dark:text-mint-400 mb-2"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>,
    getHostModalContainer(),
  );
}
