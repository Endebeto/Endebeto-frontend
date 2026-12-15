import api from "@/lib/api";
import { apiPath } from "@/lib/apiPath";

export interface Review {
  _id: string;
  review: string;
  rating: number;
  experience: string;
  user: {
    _id: string;
    name: string;
    photo?: string;
  };
  createdAt: string;
}

export interface ReviewListResponse {
  status: string;
  results: number;
  data: { reviews: Review[] };
}

export const reviewsService = {
  getForExperience: (experienceId: string) =>
    api.get<ReviewListResponse>(apiPath`/experiences/${experienceId}/reviews`),

  /** The signed-in user's own review of this experience, or `null` (U-M7). */
  getMine: (experienceId: string) =>
    api.get<{ status: string; data: { data: Review | null } }>(
      apiPath`/experiences/${experienceId}/reviews/mine`
    ),

  create: (experienceId: string, payload: { review: string; rating: number }) =>
    api.post<{ status: string; data: { review: Review } }>(
      apiPath`/experiences/${experienceId}/reviews`,
      payload
    ),

  /** Must include experienceId — reviews are nested under `/experiences/:id/reviews/:reviewId`. */
  update: (
    experienceId: string,
    reviewId: string,
    payload: { review: string; rating: number }
  ) =>
    api.patch<{ status: string; data: { review: Review } }>(
      apiPath`/experiences/${experienceId}/reviews/${reviewId}`,
      payload
    ),

  delete: (experienceId: string, reviewId: string) =>
    api.delete(apiPath`/experiences/${experienceId}/reviews/${reviewId}`),
};
