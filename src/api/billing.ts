import { apiRequest } from "./client";

/** Mirrors the backend's subscription plan. A member is on their agency owner's plan. */
export type SubscriptionPlan = "FREELANCER" | "AGENCY";

/** Mirrors the backend's subscription status. */
export type SubscriptionStatus = "TRIAL" | "ACTIVE" | "EXPIRED" | "FREE";

/** Mirrors the backend's `SubscriptionResponse` exactly — keep in sync. */
export interface SubscriptionResponse {
  plan: SubscriptionPlan;
  /** Monthly price in hryvnias, as the server prices the plan — never hardcoded here. */
  priceUah: number;
  status: SubscriptionStatus;
  /** ISO instant. */
  trialEndsAt: string;
  /** ISO instant; null until something has been paid. */
  paidUntil: string | null;
  /** ISO instant — the effective end of access, review bonus included. */
  accessUntil: string;
  daysLeft: number;
  /** True until the account's first review has earned the bonus. */
  reviewBonusAvailable: boolean;
  /** Free days the first review adds (14 at the time of writing). */
  reviewBonusDays: number;
}

/** Mirrors the backend's feedback request body. The server trims and wants 20–4000 characters. */
export interface FeedbackRequest {
  text: string;
}

export const FEEDBACK_MIN_LENGTH = 20;
export const FEEDBACK_MAX_LENGTH = 4000;

export const subscriptionQueryKey = ["billing", "subscription"] as const;

/** Every signed-in user may read it — owner, freelancer and invited members alike. */
export function getSubscription(): Promise<SubscriptionResponse> {
  return apiRequest<SubscriptionResponse>("/billing/subscription");
}

/**
 * Sends an in-app review. Answers with the subscription as it stands after the
 * review — the first review per account extends access by `reviewBonusDays`.
 * Fails with 400 (`FEEDBACK_TOO_SHORT` or validation) or 429 (`FEEDBACK_LIMIT`,
 * at most five reviews per person per day).
 */
export function submitFeedback(request: FeedbackRequest): Promise<SubscriptionResponse> {
  return apiRequest<SubscriptionResponse>("/billing/feedback", { method: "POST", body: request });
}
