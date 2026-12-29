import { apiRequest } from "./client";

/** Mirrors ContentAnalyticsService.Counts. */
export interface ContentCounts {
  planned: number;
  published: number;
  inWork: number;
  rated: number;
  /** Stars 1–3, one decimal; null when nothing is rated. */
  averageRating: number | null;
  sentToClient: number;
  approvedFirstTime: number;
  withChanges: number;
}

export interface ContentAnalytics {
  month: string;
  selectedClientId: string | null;
  totals: ContentCounts;
  /** Post format → how many, only formats that have posts. */
  byType: Record<string, number>;
  byClient: { clientId: string; clientName: string; counts: ContentCounts }[];
  published: {
    date: string;
    title: string;
    type: string;
    platforms: string[];
    clientName: string;
    rating: number | null;
  }[];
}

export const contentAnalyticsQueryKey = (month: string, clientId: string | null) =>
  ["analytics", "content", month, clientId] as const;

/** «Аналітика» → content for a month (`YYYY-MM`), one client or every visible one. */
export function getContentAnalytics(
  month: string,
  clientId: string | null,
): Promise<ContentAnalytics> {
  const params = new URLSearchParams({ month });
  if (clientId) params.set("clientId", clientId);
  return apiRequest<ContentAnalytics>(`/analytics/content?${params.toString()}`);
}
