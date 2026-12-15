import api from "@/lib/api";
import { apiPath } from "@/lib/apiPath";

export interface Review {
  _id: string;
  review: string;
  rating: number;
  user: { _id: string; name: string; photo?: string };
  createdAt?: string;
}

export interface Experience {
  _id: string;
  /** Refund design: host-chosen free-cancellation window. */
  cancellationPolicy?: "24h" | "48h" | "7d" | "none";
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  summary: string;
  price: number;
  priceDiscount?: number;
  duration: string;
  durationValue?: number;
  durationUnit?: "hours" | "days";
  maxGuests: number;
  nextOccurrenceAt?: string;
  host: {
    _id: string;
    name: string;
    email: string;
    photo?: string;
    phone?: string;
    hostStory?: string;
  };
  location: string;
  city?: string | null;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  images: string[];
  imageCover: string;
  ratingsAverage: number;
  ratingsQuantity: number;
  status?: "pending" | "approved" | "rejected";
  /** When true, the listing is hidden from guests (platform suspension). */
  suspended?: boolean;
  paused?: boolean;
  pausedAt?: string;
  suspensionReason?: string;
  suspendedAt?: string;
  updatedAt: string;
  reviews?: Review[];
  isSoldOut?: boolean;
  spotsLeft?: number | null;
  /** Upcoming bookings with a future date (used to lock schedule changes for hosts). */
  upcomingBookingsCount?: number;
  latestAnnouncement?: {
    subject: string;
    message: string;
    sentAt: string;
  };
}

// §3.17: canonical paginated shape — { status, results, total, page, limit, data: T[] }
export interface ExperienceListResponse {
  status: string;
  /** Count of items in the current page. */
  results: number;
  /** Total count across all pages. */
  total: number;
  page: number;
  limit: number;
  /** Convenience alias for ceil(total/limit). Present on some endpoints. */
  pages?: number;
  data: Experience[];
}

export interface ExperienceResponse {
  status: string;
  data: { data: Experience };
}

// factory.getAll for reviews  → { status, results: totalCount, data: { data: Review[] } }
export interface ReviewListResponse {
  status: string;
  results: number;
  data: { data: Review[] };
}

export interface ExperienceFilters {
  page?: number;
  limit?: number;
  sort?: string;
  location?: string;
  /** Free-text search (place, city, theme). */
  q?: string;
  /** Exact theme filter, combined with other options. */
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  /** When true, exclude sold-out experiences (server applies booking counts + pagination) */
  "price[gte]"?: number;
  "price[lte]"?: number;
  "ratingsAverage[gte]"?: number;
  fields?: string;
}

export interface CatalogPriceBoundsResponse {
  status: string;
  data: { data: { minPrice: number; maxPrice: number } };
}

export interface CatalogCategoriesResponse {
  status: string;
  data: { data: string[] };
}

/** Public browse sort options → GET /experiences `sort` param */
export const EXPERIENCE_BROWSE_SORT: Record<string, string> = {
  "Newest First": "-createdAt",
  "Soonest occurrence": "nextOccurrenceAt",
  "Highest Rating": "-ratingsAverage",
  "Price: Low to High": "price",
  "Price: High to Low": "-price",
};

export function buildExperiencesBrowseParams(input: {
  page: number;
  limit: number;
  sortBy: string;
  locationQ: string;
  category: string;
  minPrice: number;
  maxPriceFilter: number;
  catalogMaxPrice: number;
  minRating: number;
  dateFrom: string;
  dateTo: string;
}): ExperienceFilters {
  const sort = EXPERIENCE_BROWSE_SORT[input.sortBy] ?? "-createdAt";
  const params: ExperienceFilters = {
    page: input.page,
    limit: input.limit,
    sort,
  };
  if (input.locationQ.trim()) {
    params.q = input.locationQ.trim();
  }
  if (input.category.trim()) {
    params.category = input.category.trim();
  }
  if (input.minPrice > 0) {
    params["price[gte]"] = input.minPrice;
  }
  if (
    input.maxPriceFilter > 0 &&
    input.maxPriceFilter < input.catalogMaxPrice
  ) {
    params["price[lte]"] = input.maxPriceFilter;
  }
  if (input.minRating > 0) {
    params["ratingsAverage[gte]"] = input.minRating;
  }
  if (input.dateFrom) {
    params.dateFrom = input.dateFrom;
  }
  if (input.dateTo) {
    params.dateTo = input.dateTo;
  }
  return params;
}

export const experiencesService = {
  getAll: (params?: ExperienceFilters) =>
    api.get<ExperienceListResponse>("/experiences", { params }),

  getOne: (id: string) => api.get<ExperienceResponse>(apiPath`/experiences/${id}`),

  getSummary: () => api.get<ExperienceListResponse>("/experiences/summary"),

  getCatalogPriceBounds: () =>
    api.get<CatalogPriceBoundsResponse>("/experiences/catalog-price-bounds"),

  getCatalogCategories: () =>
    api.get<CatalogCategoriesResponse>("/experiences/catalog-categories"),

  getStats: () => api.get("/experiences/experience-stats"),

  getPending: () => api.get<ExperienceListResponse>("/experiences/pending"),

  create: (data: FormData) =>
    api.post<ExperienceResponse>("/experiences", data, { timeout: 120_000 }),

  update: (id: string, data: Partial<Experience> | FormData) =>
    api.patch<ExperienceResponse>(apiPath`/experiences/${id}`, data, {
      timeout: data instanceof FormData ? 120_000 : 15_000,
    }),

  // Host/admin Stop: clears the schedule without deleting the listing or reviews.
  stop: (id: string) =>
    api.patch<ExperienceResponse>(apiPath`/experiences/${id}/stop`),
  resume: (id: string) =>
    api.patch<ExperienceResponse & { data: { data: Experience; needsSchedule: boolean } }>(apiPath`/experiences/${id}/resume`),

  // Archive listing (past bookings and invoices are retained).
  delete: (id: string) =>
    api.delete<{ status: string; data: null }>(apiPath`/experiences/${id}`),

  // Broadcast announcement to confirmed upcoming session guests
  broadcast: (id: string, payload: { subject: string; message: string }) =>
    api.post<{
      status: string;
      data: {
        sentCount: number;
        message: string;
        emailConfigured: boolean;
        emailQueued: boolean;
        announcement?: {
          subject: string;
          message: string;
          sentAt: string;
        };
      };
    }>(apiPath`/experiences/${id}/broadcast`, payload),

  approve: (id: string) =>
    api.patch<ExperienceResponse>(apiPath`/experiences/${id}/approve`),

  reject: (id: string, reason: string) =>
    api.patch<ExperienceResponse>(apiPath`/experiences/${id}/reject`, { reason }),

  updateNextOccurrence: (id: string, nextOccurrenceAt: string) =>
    api.patch<ExperienceResponse>(apiPath`/experiences/${id}/next-occurrence`, {
      nextOccurrenceAt,
    }),

  getMyExperiences: (params?: { page?: number; limit?: number }) =>
    api.get<ExperienceListResponse>("/experiences/mine", { params }),

  getMyOne: (id: string) =>
    api.get<ExperienceResponse>(apiPath`/experiences/mine/${id}`),

  getAvailability: (id: string) =>
    api.get<{
      status: string;
      data: {
        booked: number;
        available: number;
        maxGuests: number;
        nextOccurrenceAt?: string;
      };
    }>(apiPath`/bookings/availability/${id}`),

  // Paginated reviews for a single experience
  // GET /experiences/:experienceId/reviews?page=1&limit=5&sort=-createdAt
  getReviews: (
    experienceId: string,
    params: { page?: number; limit?: number },
  ) =>
    api.get<ReviewListResponse>(apiPath`/experiences/${experienceId}/reviews`, {
      params: { sort: "-createdAt", ...params },
    }),

  /** P1-6: host email/phone — only for guests with a paid booking. */
  getHostContact: (experienceId: string) =>
    api.get<{
      status: string;
      data: { host: { name?: string; email?: string; phone?: string | null } };
    }>(apiPath`/experiences/${experienceId}/host-contact`),

  /** P1-6: message the host through Endebeto (they reply by email). */
  contactHost: (experienceId: string, message: string) =>
    api.post<{ status: string; message: string }>(
      apiPath`/experiences/${experienceId}/contact-host`,
      { message },
    ),
};
