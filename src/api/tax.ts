import { apiRequest } from "./client";

export type TaxStatus = "FOP2" | "FOP3" | "FOP3_VAT" | "OTHER";
export type TaxSchedule = "MONTHLY" | "QUARTERLY";

/** Mirrors TaxService.TaxProfile: this month's taxes, the year's limit and what falls due. */
export interface TaxProfile {
  status: TaxStatus | null;
  schedule: TaxSchedule;
  singleTax: number | null;
  militaryLevy: number | null;
  esv: number | null;
  total: number | null;
  yearIncome: number | null;
  yearLimit: number | null;
  limitPercent: number | null;
  deadlines: { date: string; what: string; amount: number | null }[];
}

export const taxProfileQueryKey = ["finance", "tax"] as const;

export function getTaxProfile(): Promise<TaxProfile> {
  return apiRequest<TaxProfile>("/finance/tax");
}

export function setTaxStatus(
  status: TaxStatus | null,
  schedule?: TaxSchedule,
): Promise<TaxProfile> {
  return apiRequest<TaxProfile>("/finance/tax", { method: "PUT", body: { status, schedule } });
}
