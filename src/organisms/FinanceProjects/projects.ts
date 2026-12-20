import type { FinanceEntry } from "../../api/finance";

/** One client's month: what the client pays and what the agency pays out for it. */
export interface FinanceProject {
  /** The client's id, or null for costs filed against no client. */
  clientId: string | null;
  name: string | null;
  income: FinanceEntry[];
  costs: FinanceEntry[];
  incomeTotal: number;
  costsTotal: number;
  profit: number;
  incomePaid: boolean;
  costsPaid: number;
  toPay: number;
  hasPending: boolean;
}

/**
 * Groups the month's own operations by client, the agency's general costs
 * last. An overdue operation carried in from an earlier month stays out: it
 * belongs to that month's project and shows under «Очікує оплати».
 */
export function groupProjects(entries: FinanceEntry[]): FinanceProject[] {
  const byClient = new Map<string, FinanceEntry[]>();
  for (const entry of entries) {
    if (entry.carriedOver) continue;
    const key = entry.clientId ?? "";
    byClient.set(key, [...(byClient.get(key) ?? []), entry]);
  }
  const projects = [...byClient.entries()].map(([key, lines]): FinanceProject => {
    const income = lines.filter((entry) => entry.direction === "IN");
    const costs = lines.filter((entry) => entry.direction === "OUT");
    const sum = (list: FinanceEntry[]) => list.reduce((total, entry) => total + entry.amount, 0);
    const incomeTotal = sum(income);
    const costsTotal = sum(costs);
    return {
      clientId: key || null,
      name: lines[0]?.clientName ?? null,
      income,
      costs,
      incomeTotal,
      costsTotal,
      profit: incomeTotal - costsTotal,
      incomePaid: income.length > 0 && income.every((entry) => entry.paymentStatus === "PAID"),
      costsPaid: costs.filter((entry) => entry.paymentStatus === "PAID").length,
      toPay: sum(costs.filter((entry) => entry.paymentStatus !== "PAID")),
      hasPending: lines.some((entry) => entry.paymentStatus !== "PAID"),
    };
  });
  return projects.sort((a, b) => {
    if (a.clientId === null) return 1;
    if (b.clientId === null) return -1;
    return b.incomeTotal - a.incomeTotal || (a.name ?? "").localeCompare(b.name ?? "");
  });
}

/** «Кому»: the person or payee when there is one, else the line's own name. */
export function lineWho(entry: FinanceEntry): { who: string; what: string | null } {
  if (entry.counterparty && entry.counterparty !== entry.title) {
    return { who: entry.counterparty, what: entry.title };
  }
  return { who: entry.title, what: entry.description };
}
