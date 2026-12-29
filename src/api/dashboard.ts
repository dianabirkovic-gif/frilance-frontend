import type { EventKind } from "./events";
import { apiRequest } from "./client";
import type { PostStatus } from "./contentPlan";

/**
 * The weekly strip is five days of the content plan, so its status taxonomy
 * is the content plan's — re-exported rather than restated so the two can't
 * drift (`api/contentPlan.ts` owns it, alongside the cycle order).
 */
export type { PostStatus };

/** Mirrors DashboardOverviewResponse and its nested records on the backend exactly — keep in sync. */
/**
 * Every panel is gated on the section it draws from, server-side — a member
 * without the grant gets the panel absent rather than a 403 for the whole
 * screen. Absent is `null` for `revenue` and an empty array for the lists,
 * so each panel renders its own "no access"/empty state.
 */
export interface DashboardOverview {
  dateLabel: string;
  greeting: string;
  /** Null without the Finance grant. */
  revenue: Revenue | null;
  /** Empty without the Clients grant. */
  attentionItems: AttentionItem[];
  /** Empty without the Content grant. */
  contentPlanWeek: ContentPlanDay[];
  financeSummary: FinanceSummary;
  /** Empty for non-owners — the roster is owner-only. */
  teamWorkload: TeamMember[];
  eventLedger: LedgerEntry[];
  /**
   * «На сьогодні»: overdue first, then today, then tomorrow. Each source is
   * gated server-side on its own section and on the caller's own clients;
   * payments only ever reach the owner.
   */
  today: TodayItem[];
}

export type TodayKind =
  "CLIENT_REQUEST" | "EVENT" | "PUBLICATION" | "CHECK" | "APPROVAL" | "TARGET_TASK" | "PAYMENT";
export type TodayWhen = "OVERDUE" | "TODAY" | "TOMORROW";

export interface TodayItem {
  kind: TodayKind;
  when: TodayWhen;
  /** `YYYY-MM-DD`. */
  date: string;
  title: string;
  clientId: string | null;
  clientName: string | null;
  /** Post type for publications/approvals, task kind for targeting, null for payments. */
  detail: string | null;
  /** Payments only. */
  amount: number | null;
  currency: string | null;
  /** Publications/approvals only — several means cross-posting. */
  platforms: string[];
  /** Events added by hand: `HH:mm`. */
  time?: string | null;
  /** An event added by hand: where to join (Zoom, Meet). */
  meetingUrl?: string | null;
}

export interface Revenue {
  amount: number;
  currency: string;
  deltaPercent: number;
  series: RevenuePoint[];
}

export interface RevenuePoint {
  date: string;
  cumulativeAmount: number;
}

export type AttentionSeverity = "HIGH" | "MID";

export interface AttentionItem {
  severity: AttentionSeverity;
  title: string;
  subtitle: string;
  metaLabel: string;
  metaIsDanger: boolean;
}

export interface ContentPlanDay {
  dayLabel: string;
  date: string;
  clientLabel: string;
  status: PostStatus;
}

export interface FinanceSummary {
  /**
   * Whose money the rows are. `AGENCY` is the owner's picture of the business;
   * `PERSONAL` is a team member's own pay — they are never sent `AGENCY`.
   * `PERSONAL` with no rows means no payouts this month.
   */
  scope: "AGENCY" | "PERSONAL";
  rows: FinanceRow[];
  /** AGENCY only: «Ціль на місяць» is set. */
  goalSet?: boolean;
}

export interface FinanceRow {
  label: string;
  amount: number;
  percentOfGoal: number;
  colorRole: "brand" | "info" | "gold";
  /** What the bar measures against: the goal, the income for a share, the tax to set aside. */
  target?: number | null;
}

export interface TeamMember {
  name: string;
  role: string;
  loadPercent: number;
  clientCount: number;
  /** How many clients they can handle; null until the owner sets it in «Команда». */
  clientNorm?: number | null;
}

export type EventTag = "MONEY" | "CONTENT" | "CLIENT" | "EVENT";
export type EventDirection = "IN" | "OUT" | "NONE";

export interface LedgerEntry {
  time: string;
  actorInitials: string;
  actorName: string;
  description: string;
  tag: EventTag;
  amount: number | null;
  direction: EventDirection;
  /** `YYYY-MM-DD`, Kyiv. */
  date?: string;
  /** Events added by hand only. */
  kind?: EventKind | null;
  id?: string | null;
  canDelete?: boolean;
  /** An event added by hand: shown in the client's cabinet, and where to join. */
  showToClient?: boolean;
  meetingUrl?: string | null;
}

export function getDashboardOverview(): Promise<DashboardOverview> {
  return apiRequest<DashboardOverview>("/dashboard/overview");
}

/** «Реєстр подій» for one month, as 2026-12. */
export function getEventLedger(month: string): Promise<LedgerEntry[]> {
  return apiRequest<LedgerEntry[]>(`/dashboard/events?month=${encodeURIComponent(month)}`);
}
