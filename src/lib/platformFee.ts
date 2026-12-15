/**
 * Endebeto's commission on each booking, as a fraction of the gross.
 *
 * MUST match the backend's `PLATFORM_FEE_RATE` (Endebeto-backend/utils/platform.js).
 * Prefer amounts or a rate from API data where they exist (invoice
 * `breakdown.platformFeeRate`, wallet `feeCents`, admin stats
 * `platformFeeRate`); this constant is for copy shown before any booking
 * exists and as a fallback when an older response omits the rate.
 */
export const PLATFORM_FEE_RATE = 0.15;

/** Share of each booking the host keeps. */
export const HOST_SHARE_RATE = 1 - PLATFORM_FEE_RATE;

/** 0.15 → "15%" */
export const formatRatePercent = (rate: number) => `${Math.round(rate * 100)}%`;

export const PLATFORM_FEE_PERCENT_LABEL = formatRatePercent(PLATFORM_FEE_RATE);
export const HOST_SHARE_PERCENT_LABEL = formatRatePercent(HOST_SHARE_RATE);
