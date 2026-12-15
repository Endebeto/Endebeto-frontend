import api from "@/lib/api";
import { apiPath } from "@/lib/apiPath";

/* ─── Platform Stats ─────────────────────────────────────── */
export type CompareWindow = "rolling30" | "month";

export interface PlatformStatsWindow {
  start: string;
  end: string;
}

export interface PlatformStats {
  /* Totals (lifetime / current state) */
  totalUsers: number;
  approvedHosts: number;
  suspendedUsers: number;
  totalBookings: number;
  upcomingBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  pendingApplications: number;
  rejectedExperiences: number;
  pendingExperiences: number;
  /** Approved, not suspended, next run still in the future (catalog “live”) */
  liveExperiences: number;
  /** Approved, not suspended, no future run (past or unset date) */
  expiredExperiences: number;
  suspendedExperiences: number;

  /* Money — all cents */
  grossRevenueCents: number;
  platformFeesCents: number;
  avgBookingValueCents: number;

  /* Period-over-period pairs (current vs previous window) */
  newUsersCurr: number;
  newUsersPrev: number;
  newHostsCurr: number;
  newHostsPrev: number;
  bookingsCurr: number;
  bookingsPrev: number;
  grossRevenueCurrCents: number;
  grossRevenuePrevCents: number;
  platformFeesCurrCents: number;
  platformFeesPrevCents: number;

  /* Payouts */
  pendingWithdrawalsCount: number;
  pendingWithdrawalsCents: number;
  paidWithdrawalsLifetimeCents: number;
  failedWithdrawalsCount: number;

  /* Reviews / ratings */
  totalReviews: number;
  reviewsCurr: number;
  /** Weighted average over approved experiences' ratings (0 when no ratings). */
  avgPlatformRating: number;

  /* Meta */
  platformFeeRate: number;
  compareWindow: CompareWindow;
  windows: { curr: PlatformStatsWindow; prev: PlatformStatsWindow };
}

export interface DashboardCharts {
  labels: string[];
  newUsers: number[];
  bookings: number[];
  revenueCents: number[];
  feesCents: number[];
}

export interface TopExperienceHost {
  _id?: string;
  name?: string;
  email?: string;
  photo?: string;
}

export interface TopExperience {
  _id: string;
  title: string;
  imageCover?: string;
  price?: number;
  ratingsAverage?: number;
  ratingsQuantity?: number;
  nextOccurrenceAt?: string | null;
  suspended?: boolean;
  bookings: number;
  grossCents: number;
  host?: TopExperienceHost | null;
}

export interface TopHost {
  _id: string;
  name?: string;
  email?: string;
  photo?: string;
  phone?: string;
  hostStatus?: "pending" | "approved" | "rejected" | "none" | null;
  bookings: number;
  grossCents: number;
  experiencesCount: number;
}

/* ─── Guest reviews (moderation) ───────────────────────────── */
export interface AdminReview {
  _id: string;
  review: string;
  rating: number;
  createdAt: string;
  user: {
    _id: string;
    name?: string;
    email?: string;
    photo?: string;
  };
  experience: {
    _id: string;
    title?: string;
    slug?: string;
  } | null;
}

/* ─── Host Applications ──────────────────────────────────── */
export interface HostApplicationMedia {
  nationalIdFront?: string;
  nationalIdBack?: string;
  personalPhoto?: string;
}

export interface AdminHostApplication {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
    phone?: string;
  };
  status: "pending" | "approved" | "rejected" | "draft" | "submitted";
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  media?: HostApplicationMedia;
  personalInfo?: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    cityRegion?: string;
    fullAddress?: string;
    languagesSpoken?: string[];
    aboutYou?: string;
  };
  experienceDetails?: {
    experienceTypes?: string[];
    specialties?: string[];
    previousExperience?: string;
  };
  rejectionReason?: string;
}

/* ─── Admin Experiences ──────────────────────────────────── */
export interface AdminExperience {
  _id: string;
  title: string;
  slug?: string;
  status: "pending" | "approved" | "rejected" | "draft";
  host: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
    phone?: string;
    hostStory?: string;
    hostStatus?: "pending" | "approved" | "rejected" | "none" | null;
    createdAt?: string;
  };
  price: number;
  duration: number | string;
  maxGuests: number;
  nextOccurrenceAt?: string;
  createdAt: string;
  imageCover?: string;
  images?: string[];
  summary?: string;
  description?: string;
  location?: {
    address?: string;
    coordinates?: [number, number];
  };
  ratingsAverage?: number;
  ratingsQuantity?: number;
  rejectionReason?: string;
  suspended?: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  suspendedBy?: { _id: string; name?: string; email?: string };
}

export type AdminBookingStatus =
  | "upcoming"
  | "completed"
  | "paymentExpired"
  | "expired"
  | "cancelled";

export interface AdminExperienceBookingStats {
  upcoming: number;
  completed: number;
  cancelled: number;
  expired: number;
  totalGuestsServed: number;
  upcomingGuests: number;
  grossRevenue: number;
  completedRevenue: number;
}

export interface AdminBooking {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
    phone?: string;
  } | null;
  price: number;
  quantity: number;
  status: AdminBookingStatus;
  paid: boolean;
  txRef?: string;
  experienceDate?: string;
  completedAt?: string;
  createdAt: string;
}

export interface AdminPlatformBooking {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
    phone?: string;
  } | null;
  experience: {
    _id: string;
    title: string;
    imageCover?: string;
    location?: string;
    price?: number;
    duration?: number;
    nextOccurrenceAt?: string | null;
    slug?: string;
    host?: {
      _id: string;
      name: string;
      email: string;
      photo?: string;
      phone?: string;
    } | null;
  } | null;
  price: number;
  quantity: number;
  status: AdminBookingStatus;
  paid: boolean;
  txRef?: string;
  experienceDate?: string;
  completedAt?: string;
  expiresAt?: string;
  createdAt: string;
  cancellationReason?: string;
}

export interface AdminBookingsSummary {
  totalBookings: number;
  totalRevenue: number;
  filteredRevenue: number;
  upcoming: number;
  completed: number;
  paymentExpired: number;
  cancelled: number;
}

export interface AdminBookingsResponse {
  status: string;
  results: number;
  total: number;
  page: number;
  limit: number;
  pages: number;
  summary: AdminBookingsSummary;
  data: AdminPlatformBooking[];
}

export interface SuspendExperienceNotifications {
  hostEmailed: boolean;
  /** Guest count for upcoming bookings (emails may be sent after the HTTP response). */
  guestsEmailed: number;
  emailConfigured: boolean;
  /** When true, notification emails are dispatched after the response returns. */
  emailQueued?: boolean;
}

/* ─── Admin Audit Logs ───────────────────────────────────── */
export interface AdminAuditLog {
  _id: string;
  admin: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
  } | null;
  action: string;
  targetType: "User" | "Experience" | "Booking" | "HostApplication" | "WithdrawalRequest" | "System";
  targetId?: string;
  targetLabel?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AdminAuditLogsResponse {
  status: string;
  results: number;
  total: number;
  page: number;
  limit: number;
  pages: number;
  data: AdminAuditLog[];
}

export interface AdminActivityFeedResponse {
  status: string;
  results: number;
  data: AdminAuditLog[];
}

/* ─── Admin Users ────────────────────────────────────────── */
export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  photo?: string;
  role: "admin" | "host" | "user";
  hostStatus?: "pending" | "approved" | "rejected" | "none" | null;
  active: boolean;
  isVerified?: boolean;
  /** @deprecated use authProvider */
  provider?: string;
  /** Backend field: local | google | facebook (legacy) */
  authProvider?: string;
  googleId?: string;
  facebookId?: string;
  createdAt?: string;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
  suspendedBy?: { _id: string; name?: string; email?: string } | null;
  hostListingSuspended?: boolean;
  hostListingSuspendedReason?: string | null;
  hostListingSuspendedAt?: string | null;
  hostListingSuspendedBy?: {
    _id: string;
    name?: string;
    email?: string;
  } | null;
  hostPayoutAccountNumber?: string | null;
  hostPayoutAccountNumberLast4?: string | null;
}

/* ─── Withdrawals ────────────────────────────────────────── */
export interface AdminWithdrawal {
  _id: string;
  host: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
    hostPayoutAccountName?: string;
    /** Last payout bank chosen by host (same field name as Mongo) */
    hostPayoutBankName?: string;
  };
  amountCents: number;
  amountETB?: number;
  status: "pending_transfer" | "paid" | "failed" | "canceled";
  destination?: {
    bankName?: string;
    accountName?: string;
    accountNumberLast4?: string;
    accountNumber?: string;
  };
  /** @deprecated prefer destination + host banking */
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  failureReason?: string;
  createdAt: string;
  processedAt?: string;
  paymentReceiptUrl?: string;
}

/* ─── API calls ──────────────────────────────────────────── */
/** Payment the gateway confirmed that needs a refund or manual fix (P2-4). */
export interface PaymentIncident {
  _id: string;
  txRef: string;
  reason:
    | "sold_out"
    | "not_scheduled"
    | "amount_mismatch"
    | "experience_unavailable"
    | "host_cancelled"
    | "other";
  message?: string;
  paidAmount?: number;
  quantity?: number;
  status: "open" | "refunded" | "booking_created" | "dismissed";
  createdAt: string;
  user?: { _id: string; name?: string; email?: string; phone?: string };
  experience?: { _id: string; title?: string };
  booking?: string;
}

export const adminService = {
  /* Stats */
  getStats: (params?: { compare?: CompareWindow }) =>
    api.get<{ status: string; data: PlatformStats }>("/admin/stats", {
      params,
    }),

  getDashboardCharts: (params?: { months?: number }) =>
    api.get<{ status: string; data: DashboardCharts }>(
      "/admin/dashboard/charts",
      { params },
    ),

  getTopExperiences: (params?: {
    limit?: number;
    by?: "revenue" | "bookings" | "rating";
  }) =>
    api.get<{ status: string; data: TopExperience[] }>(
      "/admin/dashboard/top-experiences",
      { params },
    ),

  getTopHosts: (params?: { limit?: number }) =>
    api.get<{ status: string; data: TopHost[] }>("/admin/dashboard/top-hosts", {
      params,
    }),

  getAdminReviews: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    minRating?: number;
    maxRating?: number;
  }) =>
    api.get<{
      status: string;
      results: number;
      page: number;
      pages: number;
      data: { data: AdminReview[] };
    }>("/admin/reviews", { params }),

  deleteReview: (id: string) => api.delete(apiPath`/reviews/${id}`),

  /* Host Applications */
  getHostApplicationCounts: () =>
    api.get<{
      status: string;
      data: { pending: number; approved: number; rejected: number };
    }>("/host-applications/admin/counts"),

  getHostApplications: (params?: {
    status?: string;
    page?: number;
    limit?: number;
    search?: string;
  }) =>
    api.get<{
      status: string;
      results: number;
      total: number;
      page: number;
      limit: number;
      pages: number;
      tabCounts: { pending: number; approved: number; rejected: number };
      data: { applications: AdminHostApplication[] };
    }>("/host-applications/admin/all", { params }),
  approveHostApplication: (id: string, notes?: string) =>
    api.patch(apiPath`/host-applications/${id}/approve`, { notes }),
  rejectHostApplication: (id: string, reason: string) =>
    api.patch(apiPath`/host-applications/${id}/reject`, { rejectionReason: reason }),

  /** Admin catalog: filter = live | expired | suspended | archived */
  getAdminCatalog: (
    filter: "live" | "expired" | "suspended" | "archived",
    params?: { page?: number; limit?: number; search?: string },
  ) =>
    api.get<{
      status: string;
      results: number;
      total: number;
      page: number;
      limit: number;
      pages?: number;
      data: AdminExperience[];
    }>("/experiences/admin/catalog", { params: { filter, ...params } }),

  suspendExperience: (id: string, reason: string) =>
    api.patch<{
      status: string;
      data: {
        data: AdminExperience;
        notifications: SuspendExperienceNotifications;
      };
    }>(apiPath`/experiences/${id}/suspend`, { reason }),

  reinstateExperience: (id: string) =>
    api.patch<{
      status: string;
      data: {
        data: AdminExperience;
        notifications: {
          guestsEmailed: number;
          emailConfigured: boolean;
          emailQueued?: boolean;
        };
      };
    }>(apiPath`/experiences/${id}/reinstate`),

  getAdminExperienceDetail: (id: string) =>
    api.get<{
      status: string;
      data: {
        experience: AdminExperience;
        bookingStats: AdminExperienceBookingStats;
      };
    }>(apiPath`/experiences/${id}/admin-detail`),

  getAdminExperienceBookings: (
    id: string,
    params?: { status?: AdminBookingStatus; page?: number; limit?: number },
  ) =>
    api.get<{
      status: string;
      results: number;
      total: number;
      page: number;
      pages: number;
      data: AdminBooking[];
    }>(apiPath`/experiences/${id}/admin-bookings`, { params }),

  /* Users */
  /** Backend factory.getAll: `data: { data: User[] }` */
  getUsers: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: "all" | "active" | "suspended" | "deleted";
  }) =>
    api.get<{
      status: string;
      results: number;
      data: { data: AdminUser[] };
    }>("/users", { params }),
  updateUser: (id: string, data: Partial<{ role: string; active: boolean }>) =>
    api.patch(apiPath`/users/${id}`, data),
  suspendUser: (id: string, reason?: string) =>
    api.patch<{
      status: string;
      data: {
        data: AdminUser;
        notifications: {
          userEmailed: boolean;
          emailConfigured: boolean;
          emailQueued?: boolean;
        };
      };
    }>(apiPath`/users/${id}/suspend`, { reason }),
  reinstateUser: (id: string) =>
    api.patch<{
      status: string;
      data: {
        data: AdminUser;
        notifications: {
          userEmailed: boolean;
          emailConfigured: boolean;
          emailQueued?: boolean;
        };
      };
    }>(apiPath`/users/${id}/reinstate`),

  suspendHostListings: (id: string, reason?: string) =>
    api.patch<{
      status: string;
      data: {
        data: AdminUser;
        notifications: {
          userEmailed: boolean;
          emailConfigured: boolean;
          emailQueued?: boolean;
        };
      };
    }>(apiPath`/users/${id}/suspend-host-listings`, { reason }),

  reinstateHostListings: (id: string) =>
    api.patch<{
      status: string;
      data: {
        data: AdminUser;
        notifications: {
          userEmailed: boolean;
          emailConfigured: boolean;
          emailQueued?: boolean;
        };
      };
    }>(apiPath`/users/${id}/reinstate-host-listings`),

  deleteUser: (id: string) => api.delete(apiPath`/users/${id}`),
  revealPayoutAccount: (id: string) =>
    api.get<{ status: string; data: { userId: string; name: string; bankName: string | null; accountName: string | null; accountNumber: string } }>(apiPath`/users/${id}/payout-account/reveal`),

  /* Withdrawals / Payouts */
  getWithdrawals: (params?: {
    tab?: "pending" | "history";
    page?: number;
    limit?: number;
    q?: string;
    status?: string;
  }) =>
    api.get<{
      status: string;
      results: number;
      total: number;
      page: number;
      limit: number;
      pages: number;
      dashboardTotals: {
        pendingCount: number;
        pendingAmountCents: number;
        failedCount: number;
        paidTotalCents: number;
      };
      data: { withdrawals: AdminWithdrawal[] };
    }>("/admin/payouts/withdrawals", { params }),
  listPaymentIncidents: (params: { status?: string; page?: number; limit?: number } = {}) =>
    api.get<{
      status: string;
      total: number;
      openCount: number;
      page: number;
      pages: number;
      data: { incidents: PaymentIncident[] };
    }>("/admin/payment-incidents", { params }),

  resolvePaymentIncident: (
    id: string,
    resolution: "refunded" | "booking_created" | "dismissed",
    note: string,
  ) =>
    api.patch(apiPath`/admin/payment-incidents/${id}/resolve`, { resolution, note }),

  markWithdrawalPaid: (id: string, paymentReceiptUrl: string) =>
    api.post(apiPath`/admin/payouts/withdrawals/${id}/mark-paid`, {
      paymentReceiptUrl: paymentReceiptUrl.trim(),
    }),
  markWithdrawalFailed: (id: string, reason?: string) =>
    api.post(apiPath`/admin/payouts/withdrawals/${id}/mark-failed`, { reason }),
  exportPayouts: () =>
    api.post<{
      status: string;
      data: { csv: string; filename: string; count: number };
    }>("/admin/payouts/exports"),

  /** Reveal the full account number for a single withdrawal (admin only).
   *  Every call is audit-logged on the backend with adminId + timestamp. */
  revealWithdrawalAccount: (id: string) =>
    api.get<{
      status: string;
      data: {
        withdrawalId: string;
        hostId: string;
        hostName: string;
        bankName: string | null;
        accountName: string | null;
        accountNumber: string | null;
      };
    }>(apiPath`/admin/payouts/withdrawals/${id}/reveal`),

  /* Platform-Wide Bookings */
  getAllBookings: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    q?: string;
    paid?: boolean;
  }) => api.get<AdminBookingsResponse>("/bookings", { params }),

  cancelBooking: (id: string) =>
    api.patch<{
      status: string;
      message: string;
      data: { booking: AdminPlatformBooking };
    }>(apiPath`/bookings/${id}/cancel`),

  /* Audit Logs & Real-Time Activity Feed */
  getAuditLogs: (params?: {
    page?: number;
    limit?: number;
    targetType?: string;
    targetId?: string;
    action?: string;
    adminId?: string;
    search?: string;
  }) => api.get<AdminAuditLogsResponse>("/admin/audit-logs", { params }),

  getActivityFeed: (limit?: number) =>
    api.get<AdminActivityFeedResponse>("/admin/activity-feed", {
      params: limit ? { limit } : undefined,
    }),
};
