import api from "@/lib/api";
import { apiPath } from "@/lib/apiPath";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
}

export interface AuthResponse {
  status: string;
  data: { user: User };
}

export interface User {
  _id: string;
  name: string;
  email: string;
  photo?: string;
  /** Short introduction guests see on your experience pages (approved hosts). */
  hostStory?: string;
  phone?: string;
  role: "user" | "admin";
  hostStatus: "none" | "pending" | "approved" | "rejected";
  /** When true, approved host cannot create or edit experience listings. */
  hostListingSuspended?: boolean;
  hostListingSuspendedReason?: string | null;
  hostListingSuspendedAt?: string | null;
  hostListingSuspendedBy?: {
    _id: string;
    name?: string;
    email?: string;
  } | null;
  /** Categories the host was approved to offer. Populated from their host application on approval. */
  approvedCategories?: string[];
  /** Present when returned from API; OAuth users may not use password change. `facebook` is legacy only. */
  authProvider?: "local" | "google" | "facebook";
  /** Set when Google account is linked (same email merges on OAuth). */
  googleId?: string;
  facebookId?: string;
  /** @deprecated Legacy fields; the saved payout account now comes from GET /users/me/payout-account. */
  hostPayoutBankName?: string;
  hostPayoutAccountName?: string;
  hostPayoutAccountNumber?: string;
  hostPayoutAccountNumberLast4?: string | null;
  /** ISO timestamp of the host's most-recent payout request. Used client-side
   *  to compute whether the 7-day cooldown has elapsed before enabling Withdraw. */
  lastPayoutRequestAt?: string;
  hostApplicationData?: {
    fullName?: string;
    phoneNumber?: string;
    cityRegion?: string;
    fullAddress?: string;
    languagesSpoken?: string[];
    aboutYou?: string;
    faydaId?: string;
    faydaVerified?: boolean;
    faydaVerificationDate?: string;
  };
}

export const authService = {
  login: (payload: LoginPayload) =>
    api.post<AuthResponse>("/users/login", payload),

  signup: (payload: SignupPayload) =>
    api.post<AuthResponse>("/users/signup", payload),

  logout: () => api.post<{ status: string }>("/users/logout"),

  getMe: () => api.get<{ status: string; data: { data: User } }>("/users/me"),

  updateMe: (
    data:
      | FormData
      | Partial<
          Pick<User, "name" | "photo" | "phone" | "hostStory">
        >,
  ) =>
    api.patch<{ status: string; data: { user: User } }>(
      "/users/updateMe",
      data,
      {
        headers:
          data instanceof FormData
            ? { "Content-Type": "multipart/form-data" }
            : {},
      },
    ),

  /** Soft-delete: sets `active: false`; user cannot log in afterward. */
  /** Password is required by the API when the account has one (P2-12). */
  deleteMe: (currentPassword?: string) =>
    api.delete("/users/deleteMe", {
      data: currentPassword ? { currentPassword } : {},
    }),

  /** Multipart field name must be `photo` (single image, max 5MB). */
  uploadProfilePhoto: (file: File) => {
    const form = new FormData();
    form.append("photo", file);
    return api.patch<{ status: string; data: { user: User } }>(
      "/users/me/photo",
      form,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
  },

  updatePassword: (payload: {
    passwordCurrent: string;
    password: string;
    passwordConfirm: string;
  }) => api.patch<AuthResponse>("/users/updateMyPassword", payload),

  forgotPassword: (email: string) =>
    api.post<{ status: string; message: string }>("/users/forgotPassword", {
      email,
    }),

  resetPassword: (
    token: string,
    payload: { password: string; passwordConfirm: string },
  ) => api.patch<AuthResponse>(apiPath`/users/resetPassword/${token}`, payload),

  refresh: () => api.post<{ status: string }>("/users/refresh"),

  // F-H1: POST only. The backend GET just redirects here so link-preview bots
  // cannot burn the token; the user confirms with a button.
  verifyEmail: (token: string) =>
    api.post<{ status: string; message: string }>(apiPath`/users/verifyEmail/${token}`),

  resendVerificationEmail: (email: string) =>
    api.post<{ status: string; message: string }>(
      "/users/resendVerificationEmail",
      { email },
    ),
};
