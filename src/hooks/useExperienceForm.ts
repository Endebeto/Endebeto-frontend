import { useCallback, useState, type ChangeEvent } from "react";
import {
  formatDuration,
  parseDuration,
  type DurationUnit,
  type ExperienceFieldKey,
  type ExperienceFormFields,
} from "@/lib/experienceForm";

type FieldErrors = Partial<Record<ExperienceFieldKey, string>>;

/**
 * U-M6: form state shared by the host create and edit pages: the fields, the
 * two-part duration input, and per-field errors that clear as the host types.
 */
export function useExperienceForm(initial: ExperienceFormFields) {
  const [form, setForm] = useState<ExperienceFormFields>(initial);
  const [durationValue, setDurationValue] = useState("");
  const [durationUnit, setDurationUnit] = useState<DurationUnit>("hours");
  const [errors, setErrors] = useState<FieldErrors>({});

  const clearError = useCallback((key: string) => {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key as ExperienceFieldKey];
      return next;
    });
  }, []);

  /** onChange handler for a plain input bound to `form[key]`. */
  const bind =
    (key: keyof ExperienceFormFields) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { value } = e.target;
      setForm((p) => ({ ...p, [key]: value }));
      clearError(key);
    };

  const setField = <K extends keyof ExperienceFormFields>(key: K, value: ExperienceFormFields[K]) => {
    setForm((p) => ({ ...p, [key]: value }));
    clearError(key);
  };

  const changeDurationValue = (value: string) => {
    setDurationValue(value);
    setForm((p) => ({ ...p, duration: formatDuration(value, durationUnit) }));
    clearError("duration");
  };

  const changeDurationUnit = (unit: DurationUnit) => {
    setDurationUnit(unit);
    setForm((p) => ({ ...p, duration: formatDuration(durationValue, unit) }));
    clearError("duration");
  };

  /** Prefill from a saved listing. */
  const load = (fields: ExperienceFormFields) => {
    const parsed = parseDuration(fields.duration);
    setDurationValue(parsed.val);
    setDurationUnit(parsed.unit);
    setForm(fields);
    setErrors({});
  };

  return {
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
  };
}
