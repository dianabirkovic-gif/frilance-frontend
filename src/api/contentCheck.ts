import type { PostType } from "./contentPlan";
import { apiRequest } from "./client";

/** Mirrors AgencyCheckService.CheckSettings — «Перевірка в агенції», owner only. */
export interface ContentCheckSettings {
  /** False for a freelancer: there is no agency to check in. */
  available: boolean;
  enabled: boolean;
  /** Format → user ids. A format missing here is checked by the owner and every project manager. */
  checkers: Partial<Record<PostType, string[]>>;
  people: { id: string; name: string; role: string }[];
}

export const contentCheckQueryKey = ["agency", "contentCheck"] as const;

export function getContentCheckSettings(): Promise<ContentCheckSettings> {
  return apiRequest<ContentCheckSettings>("/agency/content-check");
}

export function updateContentCheckSettings(payload: {
  enabled: boolean;
  checkers: Partial<Record<PostType, string[]>>;
}): Promise<ContentCheckSettings> {
  return apiRequest<ContentCheckSettings>("/agency/content-check", { method: "PUT", body: payload });
}
