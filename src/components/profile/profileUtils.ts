import { getFriendlyErrorMessage } from "@/lib/errors";
import type { Booking } from "@/services/bookings.service";

export type ProfileTab = "personal" | "security" | "notifications" | "bookings";

export function profileApiErrMessage(e: unknown): string {
  return getFriendlyErrorMessage(e);
}

export { formatShortDate as formatBookingDate } from "@/lib/formatDate";

export function bookingExperienceTitle(b: Booking) {
  const ex = b.experience;
  if (ex && typeof ex === "object" && "title" in ex) return ex.title;
  return "Experience";
}

/**
 * U-M8: two-factor sign-in, signed-in devices and notification preferences
 * are not built yet. Their UI stays in the code but is hidden until they ship.
 */
export const SHOW_UNBUILT_ACCOUNT_FEATURES: boolean = false;

const ALL_PROFILE_NAV: { id: ProfileTab; label: string }[] = [
  { id: "personal", label: "Personal Info" },
  { id: "bookings", label: "My Bookings" },
  { id: "security", label: "Security" },
  { id: "notifications", label: "Notifications" },
];

export const PROFILE_NAV_META = ALL_PROFILE_NAV.filter(
  (item) => SHOW_UNBUILT_ACCOUNT_FEATURES || item.id !== "notifications",
);
