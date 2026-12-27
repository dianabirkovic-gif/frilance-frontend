import type { PortalAnswer } from "./portal";
import { apiRequest, apiRequestBlob } from "./client";

/**
 * FR-08's publication lifecycle, in cycle order — clicking a status chip
 * advances to the next one and wraps. Mirrors the backend's `PostStatus`
 * enum, whose declaration order says the same thing; `PUBLISHED` is "done"
 * for every count and the only status that may carry a rating.
 */
export const POST_STATUS_ORDER = ["DRAFT", "CHECK", "REVIEW", "READY", "PUBLISHED"] as const;

export type PostStatus = (typeof POST_STATUS_ORDER)[number];

/** Mirrors the backend's `PostType` enum — the mockup's "+ Пост" type select. */
export const POST_TYPE_ORDER = ["REELS", "CAROUSEL", "POST", "STORIES", "TIKTOK"] as const;

export type PostType = (typeof POST_TYPE_ORDER)[number];

/**
 * Where a publication goes out — mirrors the backend's `SocialPlatform`.
 * Several on one post is cross-posting: one piece of work, several networks.
 */
export const SOCIAL_PLATFORM_ORDER = [
  "INSTAGRAM",
  "FACEBOOK",
  "TIKTOK",
  "YOUTUBE",
  "TELEGRAM",
  "THREADS",
  "LINKEDIN",
  "PINTEREST",
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORM_ORDER)[number];

/** The highest rating FR-08 allows ("оцінювати за 3-бальною шкалою"). */
export const MAX_POST_RATING = 3;

/**
 * «Перевірка в агенції» (CHECK) is a step only when the agency has it on; without it the
 * statuses are the four they always were.
 */
export function postStatusOrder(check: AgencyCheck | null | undefined): readonly PostStatus[] {
  return check?.enabled
    ? POST_STATUS_ORDER
    : POST_STATUS_ORDER.filter((status) => status !== "CHECK");
}

/** May this person send a post of this format to the client (or is there no agency check)? */
export function canSendToClient(check: AgencyCheck | null | undefined, type: PostType): boolean {
  return !check?.enabled || check.canCheck.includes(type);
}

/**
 * The next status on a click. With the agency check on, a post waiting for the check moves on
 * only for someone who checks its format; for anyone else the click does nothing.
 */
export function nextPostStatus(
  status: PostStatus,
  check?: AgencyCheck | null,
  type?: PostType,
): PostStatus {
  const order = postStatusOrder(check);
  if (status === "CHECK" && type && !canSendToClient(check, type)) {
    return status;
  }
  const index = order.indexOf(status);
  return order[(index + 1) % order.length];
}

/** Mirrors ContentPlanResponse.AgencyCheckDto. */
export interface AgencyCheck {
  enabled: boolean;
  /** The formats this person checks. */
  canCheck: PostType[];
}

/** One check in the agency, team only. */
export interface AgencyCheckEntry {
  decision: "APPROVED" | "RETURNED";
  comment: string | null;
  by: string | null;
  at: string;
}

export function checkPost(
  id: string,
  decision: "APPROVE" | "RETURN",
  comment: string | null,
): Promise<Post> {
  return apiRequest<Post>(`/content-plan/posts/${id}/check`, {
    method: "POST",
    body: { decision, comment },
  });
}

export function getPostChecks(id: string): Promise<AgencyCheckEntry[]> {
  return apiRequest<AgencyCheckEntry[]>(`/content-plan/posts/${id}/checks`);
}

/** Mirrors ContentPlanResponse.PostDto on the backend exactly — keep in sync. */
export interface Post {
  id: string;
  clientId: string;
  clientName: string;
  type: PostType;
  title: string;
  /** `YYYY-MM-DD`. */
  scheduledDate: string;
  status: PostStatus;
  /** Null until a published post is rated. */
  rating: number | null;
  /**
   * Who wrote it — the member who created the post, stamped server-side.
   * Null for posts created before the backend recorded authorship.
   */
  authorId: string | null;
  authorName: string | null;
  /**
   * Free-form note about the post (#24) — sanitized HTML from the server, or
   * null when there is none. It belongs in a rich-text editor; anywhere else,
   * rendering it is a decision about markup you own.
   */
  note: string | null;
  /** Where it goes out; never empty (old posts read as their type's network). */
  platforms: SocialPlatform[];
  /** The caption the client reads in their cabinet; plain text. The note is never shown to them. */
  caption: string | null;
  /** The client's latest answer from their cabinet, or null. */
  clientDecision: ClientDecision | null;
  /** What the client asked to change. */
  clientComment: string | null;
  /** ISO instant of the client's answer. */
  clientDecidedAt: string | null;
  /** Who on the client's side answered, when known. */
  clientDecidedBy?: string | null;
  /** Photos and videos attached to the post, in upload order. */
  media: PostMedia[];
}

/** Mirrors ContentPlanResponse.PostMediaDto on the backend. */
export interface PostMedia {
  id: string;
  kind: "IMAGE" | "VIDEO";
  name: string;
  contentType: string;
  sizeBytes: number;
}

/** The backend's own limit on files per post (TOO_MANY_FILES past it). */
export const MAX_POST_MEDIA = 20;

/** Mirrors ClientDecision on the backend. */
export type ClientDecision = "APPROVED" | "CHANGES_REQUESTED";

/** Mirrors ContentPlanResponse.ContentPlanClientDto — the section's own client picker. */
export interface ContentPlanClient {
  id: string;
  name: string;
  /**
   * The client's cooperation is finished («Завершено» — an ARCHIVED client).
   * It stays in the picker because its months are still worth reading, but no
   * new post may be planned for it; the backend refuses the write either way.
   * See `../freelance-all/new-requirements.md` #23.
   */
  archived: boolean;
}

/** Mirrors ContentPlanResponse.ContentPlanDto on the backend exactly — keep in sync. */
export interface ContentPlan {
  /** `YYYY-MM`. */
  month: string;
  selectedClientId: string | null;
  clients: ContentPlanClient[];
  totalPosts: number;
  publishedPosts: number;
  posts: Post[];
  /** «Перевірка в агенції»: on or off, and which formats this person checks. */
  agencyCheck?: AgencyCheck;
}

/** Mirrors CreatePostRequest — `status` omitted means DRAFT, the FR's default. */
export interface CreatePostPayload {
  clientId: string;
  type: PostType;
  title: string;
  scheduledDate: string;
  status?: PostStatus;
  /** Null clears it; on update, omitting it means the same — the PUT is a full replacement. */
  note: string | null;
  /** Omitted or empty keeps what the post has (a new post gets its type's network). */
  platforms?: SocialPlatform[];
  /** The caption for the client cabinet; null clears it. */
  caption?: string | null;
}

/** Mirrors UpdatePostRequest — a full replacement, every field required. */
export interface UpdatePostPayload extends CreatePostPayload {
  status: PostStatus;
}

/**
 * The TanStack cache identity of one month of one client's plan — it lives
 * next to the request it stands for because two screens now read the same
 * months: the content plan itself, and the client drawer's «Контент-план»
 * tab. `usePostMutations` invalidates the whole `contentPlan` prefix after
 * every write, so a second key under another name would quietly go stale.
 */
export function contentPlanQueryKey(month: string, clientId: string | null) {
  return ["contentPlan", month, clientId] as const;
}

export function getContentPlan(month: string, clientId: string | null): Promise<ContentPlan> {
  const params = new URLSearchParams({ month });
  if (clientId) {
    params.set("clientId", clientId);
  }
  return apiRequest<ContentPlan>(`/content-plan?${params.toString()}`);
}

export function createPost(payload: CreatePostPayload): Promise<Post> {
  return apiRequest<Post>("/content-plan/posts", { method: "POST", body: payload });
}

export function updatePost(id: string, payload: UpdatePostPayload): Promise<Post> {
  return apiRequest<Post>(`/content-plan/posts/${id}`, { method: "PUT", body: payload });
}

/** Drag and drop: only the date changes (Diana, Dec 27). */
export function movePost(id: string, scheduledDate: string): Promise<Post> {
  return apiRequest<Post>(`/content-plan/posts/${id}/date`, {
    method: "PATCH",
    body: { scheduledDate },
  });
}

export function updatePostStatus(id: string, status: PostStatus): Promise<Post> {
  return apiRequest<Post>(`/content-plan/posts/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

/** `null` clears the rating — the mockup's "скинути". */
export function updatePostRating(id: string, rating: number | null): Promise<Post> {
  return apiRequest<Post>(`/content-plan/posts/${id}/rating`, {
    method: "PATCH",
    body: { rating },
  });
}

/** Every answer from the client's cabinet on this post: who approved, who asked for changes. */
export function getPostClientDecisions(postId: string): Promise<PortalAnswer[]> {
  return apiRequest<PortalAnswer[]>(`/content-plan/posts/${postId}/client-decisions`);
}

export function deletePost(id: string): Promise<void> {
  return apiRequest<void>(`/content-plan/posts/${id}`, { method: "DELETE" });
}

/** Adds one photo or video to a post; the server checks type and size again. */
export function uploadPostMedia(postId: string, file: File): Promise<PostMedia> {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<PostMedia>(`/content-plan/posts/${postId}/media`, { method: "POST", body });
}

export function deletePostMedia(postId: string, mediaId: string): Promise<void> {
  return apiRequest<void>(`/content-plan/posts/${postId}/media/${mediaId}`, { method: "DELETE" });
}

/** The file itself, fetched with the session token so it can become an object URL. */
export function getPostMediaContent(postId: string, mediaId: string): Promise<Blob> {
  return apiRequestBlob(`/content-plan/posts/${postId}/media/${mediaId}/content`);
}
