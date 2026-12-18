import type { AppSection } from "./auth";
import { apiRequest } from "./client";

/** Mirrors SectionSwitches.SectionSettings on the backend — keep in sync. */
export interface SectionSettings {
  /** The sections the owner may switch off, in display order. */
  switchable: AppSection[];
  /** Switched off for everyone in this workspace. */
  disabled: AppSection[];
}

export const sectionSettingsQueryKey = ["sectionSettings"] as const;

export function getSectionSettings(): Promise<SectionSettings> {
  return apiRequest<SectionSettings>("/settings/sections");
}

export function updateSectionSettings(disabled: AppSection[]): Promise<SectionSettings> {
  return apiRequest<SectionSettings>("/settings/sections", { method: "PUT", body: { disabled } });
}
