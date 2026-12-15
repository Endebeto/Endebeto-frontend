/**
 * Money formatting. Amounts from the API are integer cents (santim).
 * One locale everywhere so the same amount never renders two ways.
 */
const AMOUNT_FORMAT: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};

/** 123450 → "1,234.50" (no currency label). */
export function formatEtbAmount(cents: number): string {
  const value = Number.isFinite(cents) ? cents / 100 : 0;
  return value.toLocaleString("en-US", AMOUNT_FORMAT);
}

/** 123450 → "ETB 1,234.50". */
export function etb(cents: number): string {
  return `ETB ${formatEtbAmount(cents)}`;
}
