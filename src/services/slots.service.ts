import api from "@/lib/api";
import { apiPath } from "@/lib/apiPath";
import { SESSION_TIME_ZONE } from "@/lib/sessionTime";

export interface ExperienceSlot {
  _id: string;
  experience: string;
  host: string;
  startTime: string;
  endTime: string;
  maxGuests: number;
  bookedGuests: number;
  availableSpots: number;
  price: number | null;
  status: "open" | "full" | "cancelled" | "completed";
  cutoffHours: number;
  isRecurring?: boolean;
  recurringRuleId?: string | null;
  note?: string;
  isBookable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RecurringSlotRule {
  daysOfWeek: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  timeOfDay: string; // "HH:MM" 24h
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  /**
   * IANA zone `timeOfDay` is in. Defaults to Addis Ababa (U-H2): sessions run
   * on Ethiopian time, wherever the host's browser happens to be.
   */
  timeZone?: string;
}

export interface CreateSingleSlotPayload {
  startTime: string;
  endTime?: string;
  maxGuests?: number;
  price?: number | null;
  cutoffHours?: number;
  note?: string;
}

export interface CreateRecurringSlotsPayload {
  recurring: RecurringSlotRule;
  maxGuests?: number;
  price?: number | null;
  cutoffHours?: number;
  note?: string;
}

export interface UpdateSlotPayload {
  maxGuests?: number;
  price?: number | null;
  cutoffHours?: number;
  status?: "open" | "cancelled";
  note?: string;
}

export interface SlotsResponse {
  status: string;
  results: number;
  data: {
    slots: ExperienceSlot[];
    experience: {
      id: string;
      title: string;
      defaultMaxGuests: number;
      defaultPrice: number;
      duration?: string;
    };
  };
}

export interface SingleSlotResponse {
  status: string;
  data: {
    slot: ExperienceSlot;
  };
}

export interface BatchSlotsResponse {
  status: string;
  results: number;
  data: {
    slots: ExperienceSlot[];
    recurringRuleId: string;
  };
}

export const slotsService = {
  getExperienceSlots: (
    experienceId: string,
    params?: { from?: string; to?: string; includeCancelled?: boolean }
  ) =>
    api.get<SlotsResponse>(apiPath`/experiences/${experienceId}/slots`, {
      params,
    }),

  createSingleSlot: (experienceId: string, payload: CreateSingleSlotPayload) =>
    api.post<SingleSlotResponse>(apiPath`/experiences/${experienceId}/slots`, payload),

  createRecurringSlots: (
    experienceId: string,
    payload: CreateRecurringSlotsPayload
  ) =>
    api.post<BatchSlotsResponse>(apiPath`/experiences/${experienceId}/slots`, {
      ...payload,
      recurring: {
        ...payload.recurring,
        timeZone: payload.recurring.timeZone ?? SESSION_TIME_ZONE,
      },
    }),

  updateSlot: (
    experienceId: string,
    slotId: string,
    payload: UpdateSlotPayload
  ) =>
    api.patch<SingleSlotResponse>(
      apiPath`/experiences/${experienceId}/slots/${slotId}`,
      payload
    ),

  deleteSlot: (experienceId: string, slotId: string) =>
    api.delete<{ status: string; message?: string }>(
      apiPath`/experiences/${experienceId}/slots/${slotId}`
    ),
};
