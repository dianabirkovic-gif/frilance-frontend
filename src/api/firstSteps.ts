import { apiRequest } from "./client";

export type FirstStepKey = "CLIENT" | "POST" | "CABINET" | "TELEGRAM" | "TEAM" | "PAYMENT_DETAILS";

/** Mirrors FirstStepsController.FirstSteps — «Перші кроки», ticked from what is in the account. */
export interface FirstSteps {
  show: boolean;
  steps: { key: FirstStepKey; done: boolean }[];
}

export const firstStepsQueryKey = ["me", "firstSteps"] as const;

export function getFirstSteps(): Promise<FirstSteps> {
  return apiRequest<FirstSteps>("/me/first-steps");
}

export function hideFirstSteps(): Promise<FirstSteps> {
  return apiRequest<FirstSteps>("/me/first-steps/hide", { method: "POST" });
}
