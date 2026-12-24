import { apiRequest } from "./client";

/** Mirrors GoalController.GoalDto: «Ціль на місяць»; all null when none is set yet. */
export interface FinanceGoal {
  revenueGoal: number | null;
  taxPercent: number | null;
  /** The month it was set for, as 2026-12; it holds from then on. */
  since: string | null;
}

export const financeGoalQueryKey = ["finance", "goal"] as const;

export function getFinanceGoal(): Promise<FinanceGoal> {
  return apiRequest<FinanceGoal>("/finance/goal");
}

/** Applies from the current month on. */
export function saveFinanceGoal(goal: { revenueGoal: number; taxPercent: number | null }): Promise<FinanceGoal> {
  return apiRequest<FinanceGoal>("/finance/goal", { method: "PUT", body: goal });
}
