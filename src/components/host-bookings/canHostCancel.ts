import type { Booking } from "@/services/bookings.service";

/** True when the host may still cancel this booking with a refund (P2-4). */
export function canHostCancel(b: Booking): boolean {
  if (b.status !== "upcoming" || !b.paid) return false;
  const when = b.experienceDate ? new Date(b.experienceDate).getTime() : NaN;
  return Number.isFinite(when) && when > Date.now();
}
