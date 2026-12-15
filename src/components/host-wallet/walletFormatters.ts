/** Amount without the currency label, e.g. "1,234.50". One implementation in lib/money. */
export { formatEtbAmount as etb } from "@/lib/money";

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export const PAGE_SIZE = 10;

export const statusCfg: Record<string, { label: string; cls: string }> = {
  pending_transfer: {
    label: "Pending",
    cls: "bg-[#ffddb8]/60 text-[#653e00] dark:bg-amber-900/40 dark:text-amber-300",
  },
  paid: {
    label: "Paid",
    cls: "bg-secondary-container text-on-secondary-fixed-variant dark:bg-mint-900/40 dark:text-mint-400",
  },
  failed: {
    label: "Failed",
    cls: "bg-error-container text-on-error-container dark:bg-red-900/40 dark:text-red-300",
  },
  canceled: {
    label: "Cancelled",
    cls: "bg-zinc-100 text-zinc-600 dark:bg-night-800 dark:text-night-400",
  },
};

export const PAYOUT_BANKS = [
  "Commercial Bank of Ethiopia (CBE)",
  "Bank of Abyssinia (BOA)",
  "Awash Bank",
] as const;

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
