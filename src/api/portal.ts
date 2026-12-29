import type { ClientDecision, PostType, SocialPlatform } from "./contentPlan";
import type { ClientRequest } from "./clientWork";
import { apiRequest } from "./client";
import type { CampaignPlatform, CampaignStatus, Metrics } from "./targetAds";

/** Who a person on the client's side is. Mirrors PortalRole on the backend. */
export type PortalRole = "OWNER" | "ADMIN" | "MANAGER" | "MARKETER" | "OTHER";

export const PORTAL_ROLES: PortalRole[] = ["OWNER", "ADMIN", "MANAGER", "MARKETER", "OTHER"];

/** What one person may do in the cabinet. The content plan is always visible. */
export interface PortalAccess {
  canApprove: boolean;
  seeAds: boolean;
  seePayments: boolean;
  canRequest: boolean;
}

/** Mirrors PortalDtos.PortalPersonDto — one person on the client's side with their own link. */
export interface PortalPerson extends PortalAccess {
  id: string;
  name: string | null;
  role: PortalRole;
  token: string;
  createdAt: string;
  /** The formats this person approves; empty means every format. */
  approveTypes?: PostType[];
}

/** Mirrors PortalDtos.PortalPersonRequest. */
export interface PortalPersonPayload extends PortalAccess {
  name: string | null;
  role: PortalRole;
  /** The formats this person approves; empty means every format. */
  approveTypes?: PostType[];
}

/** A sensible start for each role; the agency can change any of it. */
export const DEFAULT_ACCESS: Record<PortalRole, PortalAccess> = {
  OWNER: { canApprove: true, seeAds: true, seePayments: true, canRequest: true },
  ADMIN: { canApprove: true, seeAds: true, seePayments: false, canRequest: true },
  MANAGER: { canApprove: false, seeAds: true, seePayments: false, canRequest: true },
  MARKETER: { canApprove: true, seeAds: true, seePayments: false, canRequest: true },
  OTHER: { canApprove: false, seeAds: false, seePayments: false, canRequest: false },
};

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
  /** Who on the client's side answered, when known. */
  clientDecidedBy?: string | null;
  /** Photos and videos on the post, in the order the team added them. */
  media: PortalMedia[];
  /** Every answer from the cabinet on this post, oldest first. */
  decisions?: PortalAnswer[];
  /** May the person on this link approve this post (their right and its format)? */
  canApprove?: boolean;
}

/** Mirrors PortalDtos.PortalDecisionDto — one answer from the cabinet: who, what, when. */
export interface PortalAnswer {
  decision: ClientDecision;
  comment: string | null;
  /** «Олена, власник»; null when the link has no name. */
  by: string | null;
  /** ISO instant. */
  at: string;
}

/** Mirrors PortalDtos.PortalMediaDto — no size or type: the client only looks. */
export interface PortalMedia {
  id: string;
  kind: "IMAGE" | "VIDEO";
  name: string;
}

/**
 * A file's public address inside the cabinet. The link token is the only key,
 * as for the rest of the cabinet, so an <img> or <video> can load it directly.
 */
export function portalMediaUrl(token: string, mediaId: string): string {
  return `${import.meta.env.VITE_API_BASE_URL}/portal/${encodeURIComponent(token)}/media/${encodeURIComponent(mediaId)}`;
}

export interface PortalCampaign {
  name: string;
  platform: CampaignPlatform;
  status: CampaignStatus;
  startDate: string;
  endDate: string | null;
  metrics: Metrics;
}

export type PortalInvoiceStatus = "PENDING" | "OVERDUE" | "PAID";

/** Mirrors PortalDtos.PortalInvoiceDto — an invoice as the client sees it, with no internal note. */
export interface PortalInvoice {
  id: string;
  title: string;
  invoiceNumber: string | null;
  amount: number;
  currency: string;
  /** `YYYY-MM-DD`. */
  issueDate: string;
  /** `YYYY-MM-DD`, or null when no deadline was set. */
  dueDate: string | null;
  status: PortalInvoiceStatus;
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
  /** Whether the agency keeps finances here; off, the cabinet has no «Оплата» tab. */
  financeEnabled: boolean;
  /** Every unpaid invoice, whatever month it is from, plus those issued in the month on screen. */
  invoices: PortalInvoice[];
  /** The agency's payment details as they typed them, or null. */
  paymentDetails: string | null;
  /** «Домовленості» as the agency wrote them; null when nothing is written. */
  agreements: string | null;
  /** The client's own requests, newest first. */
  requests: ClientRequest[];
  /** Who this link belongs to. */
  viewerName?: string | null;
  viewerRole?: PortalRole;
  /** Whether this person may approve posts and send requests; missing means yes. */
  canApprove?: boolean;
  canRequest?: boolean;
  /** «Найближчі зустрічі»: the Zoom calls and meetings the team chose to show, soonest first. */
  meetings?: PortalMeeting[];
}

/** Mirrors PortalDtos.PortalMeetingDto. `startsAt` is an ISO instant. */
export interface PortalMeeting {
  id: string;
  title: string;
  kind: "ZOOM" | "SHOOT" | "MEETING" | "OTHER";
  startsAt: string;
  meetingUrl: string | null;
}

export type PortalDecision = "APPROVE" | "REQUEST_CHANGES";

export const portalPeopleQueryKey = (clientId: string) => ["portalPeople", clientId] as const;

export function getPortalPeople(clientId: string): Promise<PortalPerson[]> {
  return apiRequest<PortalPerson[]>(`/clients/${clientId}/portal-people`);
}

export function addPortalPerson(
  clientId: string,
  payload: PortalPersonPayload,
): Promise<PortalPerson> {
  return apiRequest<PortalPerson>(`/clients/${clientId}/portal-people`, {
    method: "POST",
    body: payload,
  });
}

export function updatePortalPerson(
  clientId: string,
  personId: string,
  payload: PortalPersonPayload,
): Promise<PortalPerson> {
  return apiRequest<PortalPerson>(`/clients/${clientId}/portal-people/${personId}`, {
    method: "PUT",
    body: payload,
  });
}

/** A new address for the same person: the old one stops working at once. */
export function renewPortalPerson(clientId: string, personId: string): Promise<PortalPerson> {
  return apiRequest<PortalPerson>(`/clients/${clientId}/portal-people/${personId}/renew`, {
    method: "POST",
  });
}

export function removePortalPerson(clientId: string, personId: string): Promise<void> {
  return apiRequest<void>(`/clients/${clientId}/portal-people/${personId}`, { method: "DELETE" });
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

/** «Новий запит» from the cabinet. The team gets it as a task and, where set up, in Telegram. */
export function createPortalRequest(
  token: string,
  request: { title: string; details: string | null; urgent: boolean },
): Promise<ClientRequest> {
  return apiRequest<ClientRequest>(`/portal/${encodeURIComponent(token)}/requests`, {
    method: "POST",
    auth: false,
    body: request,
  });
}

/** «Сповіщення в Telegram» for this person in the cabinet. */
export interface PortalTelegram {
  available: boolean;
  connected: boolean;
}

export function getPortalTelegram(token: string): Promise<PortalTelegram> {
  return apiRequest<PortalTelegram>(`/portal/${encodeURIComponent(token)}/telegram`, {
    auth: false,
  });
}

/** A one-time bot link (30 minutes) that ties this person's Telegram to this cabinet link. */
export function startPortalTelegram(token: string): Promise<{ url: string }> {
  return apiRequest<{ url: string }>(`/portal/${encodeURIComponent(token)}/telegram/link`, {
    method: "POST",
    auth: false,
  });
}

export function stopPortalTelegram(token: string): Promise<PortalTelegram> {
  return apiRequest<PortalTelegram>(`/portal/${encodeURIComponent(token)}/telegram`, {
    method: "DELETE",
    auth: false,
  });
}
