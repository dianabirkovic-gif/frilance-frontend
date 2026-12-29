import { apiRequest } from "./client";

/** The blocks on «Огляд» a person can move. «Перші кроки» always stays on top. */
export type DashboardBlock =
  "today" | "revenue" | "attention" | "content" | "finance" | "team" | "events";

/** The order the page had before anyone moved anything; also the order a new block takes. */
export const DEFAULT_DASHBOARD_ORDER: DashboardBlock[] = [
  "today",
  "revenue",
  "attention",
  "content",
  "finance",
  "team",
  "events",
];

export const dashboardOrderQueryKey = ["me", "dashboardOrder"] as const;

/** Mirrors DashboardOrderController.DashboardOrder: empty means the default order. */
export function getDashboardOrder(): Promise<{ order: DashboardBlock[] }> {
  return apiRequest<{ order: DashboardBlock[] }>("/me/dashboard-order");
}

export function saveDashboardOrder(order: DashboardBlock[]): Promise<{ order: DashboardBlock[] }> {
  return apiRequest<{ order: DashboardBlock[] }>("/me/dashboard-order", {
    method: "PUT",
    body: { order },
  });
}

/**
 * A saved order with unknown keys dropped. A block the saved order lacks (one this person could
 * not see when they saved, or a new one) goes at the end, so nothing they arranged moves.
 */
export function resolveOrder(saved: readonly string[] | undefined): DashboardBlock[] {
  const known = (saved ?? []).filter((key): key is DashboardBlock =>
    (DEFAULT_DASHBOARD_ORDER as string[]).includes(key),
  );
  const result = [...new Set(known)];
  return [...result, ...DEFAULT_DASHBOARD_ORDER.filter((key) => !result.includes(key))];
}

/** How wide each block is on a desktop row of three units, and its share of the row. */
const UNITS: Record<DashboardBlock, number> = {
  today: 3,
  events: 3,
  revenue: 2,
  attention: 1,
  content: 1,
  finance: 1,
  team: 1,
};
const SHARE: Partial<Record<DashboardBlock, string>> = { revenue: "1.7fr", team: "1.1fr" };

/** A block's share of a shared desktop row, as a flex grow (the same shares the row's columns use). */
export function blockShare(block: DashboardBlock): number {
  return Number.parseFloat(SHARE[block] ?? "1fr");
}

/**
 * Lays the visible blocks out in rows the way the page always did: a block of three units takes a
 * row alone, smaller ones share a row until it holds three. The default order gives the old rows:
 * income beside «Потребує уваги», then content, finance and team side by side.
 */
export function rowsOf(blocks: DashboardBlock[]): { blocks: DashboardBlock[]; columns: string }[] {
  const rows: DashboardBlock[][] = [];
  let current: DashboardBlock[] = [];
  let used = 0;
  for (const block of blocks) {
    const units = UNITS[block];
    if (used + units > 3) {
      if (current.length) rows.push(current);
      current = [];
      used = 0;
    }
    current.push(block);
    used += units;
  }
  if (current.length) rows.push(current);
  return rows.map((row) => ({
    blocks: row,
    columns:
      row.length === 1
        ? "minmax(0, 1fr)"
        : row.map((b) => `minmax(0, ${SHARE[b] ?? "1fr"})`).join(" "),
  }));
}
