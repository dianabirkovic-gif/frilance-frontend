import { apiRequest } from "./client";

/** Mirrors MetaService: Meta stats for the site owner's own clients (stage 1). */
export interface MetaAsset {
  id: string;
  name: string;
}

export interface MetaLink {
  adAccountId: string | null;
  instagramAccountId: string | null;
}

export function getMetaStatus(): Promise<{ available: boolean }> {
  return apiRequest("/meta/status");
}

export function getMetaAccounts(): Promise<{
  adAccounts: MetaAsset[];
  instagramAccounts: MetaAsset[];
}> {
  return apiRequest("/meta/accounts");
}

export function getMetaLink(clientId: string): Promise<MetaLink> {
  return apiRequest(`/meta/clients/${clientId}`);
}

export function saveMetaLink(clientId: string, link: MetaLink): Promise<MetaLink> {
  return apiRequest(`/meta/clients/${clientId}`, { method: "PUT", body: link });
}

export function syncMeta(): Promise<{ clients: number; campaigns: number; days: number }> {
  return apiRequest("/meta/sync", { method: "POST" });
}
