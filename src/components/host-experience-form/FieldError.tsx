import { AlertCircle } from "lucide-react";

/** Inline error under a host form field. Link it with `aria-describedby={id}`. */
export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  );
}
