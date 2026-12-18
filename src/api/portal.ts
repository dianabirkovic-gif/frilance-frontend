import type { ClientDecision, PostType, SocialPlatform } from "./contentPlan";
import { apiRequest } from "./client";
import type { CampaignPlatform, CampaignStatus, Metrics } from "./targetAds";

/** Mirrors PortalDtos.PortalLinkDto — the agency's view of a client's cabinet link. */
export interface PortalLink {
  active: boolean;
  token: string | null;
  createdAt: string | null;
}

export type PortalPostStatus = "REVIEW" | "READY" | "PUBLISHED";

/** Mirrors PortalDtos.PortalPostDto — a post as the client sees it. */
export interface PortalPost {
  id: string;
  date: string;
  type: PostType;
  title: string;
  status: PortalPostStatus;
  platforms: SocialPlatform[];
  caption: string | null;
  clientDecision: ClientDecision | null;
  clientComment: string | null;
}

export interface PortalCampaign {
  name: string;
  platform: CampaignPlatform;
  status: CampaignStatus;
  startDate: string;
  endDate: string | null;
  metrics: Metrics;
}

/** Mirrors PortalDtos.PortalDto — one month of the client cabinet. */
export interface Portal {
  clientName: string;
  agencyName: string | null;
  month: string;
  contentEnabled: boolean;
  targetEnabled: boolean;
  posts: PortalPost[];
  campaigns: PortalCampaign[];
}

export type PortalDecision = "APPROVE" | "REQUEST_CHANGES";

export const portalLinkQueryKey = (clientId: string) => ["portalLink", clientId] as const;

export function getPortalLink(clientId: string): Promise<PortalLink> {
  return apiRequest<PortalLink>(`/clients/${clientId}/portal-link`);
}

/** Makes the link, or replaces it — the old address stops working. */
export function createPortalLink(clientId: string): Promise<PortalLink> {
  return apiRequest<PortalLink>(`/clients/${clientId}/portal-link`, { method: "POST" });
}

export function revokePortalLink(clientId: string): Promise<void> {
  return apiRequest<void>(`/clients/${clientId}/portal-link`, { method: "DELETE" });
}

/** The address the client opens. Built here so it always matches where the site runs. */
export function portalUrl(token: string): string {
  return `${window.location.origin}/portal/${token}`;
}

// The client's side: no account, so no bearer token is sent.

export function getPortal(token: string, month: string): Promise<Portal> {
  return apiRequest<Portal>(`/portal/${encodeURIComponent(token)}?month=${month}`, { auth: false });
}

export function decidePortalPost(
  token: string,
  postId: string,
  decision: PortalDecision,
  comment: string | null,
): Promise<PortalPost> {
  return apiRequest<PortalPost>(`/portal/${encodeURIComponent(token)}/posts/${postId}/decision`, {
    method: "POST",
    auth: false,
    body: { decision, comment },
  });
}
