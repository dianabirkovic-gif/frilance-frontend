import type { ResultPayload } from "../../api/targetAds";
import { MAX_IMPORT_ROWS } from "./limits";
import { parseDate, parseNumber, type CsvTable, type DateFormat } from "./adStatsImport";

/**
 * Sales from a shop's or CRM's export (KeyCRM, SalesDrive, Horoshop, Shopify…).
 * Two shapes are common, and both work:
 * - one row per order: a date and an amount — each row is one sale;
 * - one row per day: a date, a count of sales and a total.
 * Either way the result is one row per day, so a project with a hundred
 * purchases a day loads a month in one file.
 */
export interface SalesMapping {
  date: number | null;
  amount: number | null;
  /** The column with a count of sales; null means every row is one sale. */
  count: number | null;
}

const DATE = ["дата", "date", "day", "день", "створено", "created", "order date", "дата замовлення"];
const AMOUNT = ["сума", "total", "amount", "revenue", "дохід", "виручка", "оплачено", "paid", "вартість", "price"];
const COUNT = ["кількість продажів", "кількість замовлень", "продажі", "замовлень", "sales", "orders", "покупки"];

function norm(header: string): string {
  return header.toLowerCase().replace(/\s+/g, " ").trim();
}

export function autoMapSales(headers: string[]): SalesMapping {
  const normalized = headers.map(norm);
  const used = new Set<number>();
  const pick = (synonyms: string[]): number | null => {
    for (const synonym of synonyms) {
      const index = normalized.findIndex((header, i) => !used.has(i) && header !== "" && header.includes(synonym));
      if (index !== -1) {
        used.add(index);
        return index;
      }
    }
    return null;
  };
  const date = pick(DATE);
  const count = pick(COUNT);
  const amount = pick(AMOUNT);
  return { date, amount, count };
}

/** The header row: the first one with a date column and an amount or count column. */
export function findSalesTable(rows: string[][]): CsvTable | null {
  for (let i = 0; i < rows.length; i++) {
    const mapping = autoMapSales(rows[i]);
    if (mapping.date !== null && (mapping.amount !== null || mapping.count !== null)) {
      return { headers: rows[i], rows: rows.slice(i + 1) };
    }
  }
  const first = rows.findIndex((cells) => cells.filter((cell) => cell.trim() !== "").length >= 2);
  return first === -1 ? null : { headers: rows[first], rows: rows.slice(first + 1) };
}

export interface SalesBuildResult {
  rows: ResultPayload[];
  /** Rows without a date: titles, totals, blanks. */
  skipped: number;
  /** Lines whose amount or count is not a number or is negative. */
  problemLines: number[];
  tooMany: boolean;
}

const money = (value: number) => Math.round(value * 100) / 100;

/** Adds up the file into one row per day. A bad figure is left out and its line reported, never guessed. */
export function buildSalesRows(table: CsvTable, mapping: SalesMapping, dateFormat: DateFormat): SalesBuildResult {
  const byDate = new Map<string, { sales: number; revenue: number }>();
  const problemLines: number[] = [];
  let skipped = 0;
  if (mapping.date === null) return { rows: [], skipped: table.rows.length, problemLines, tooMany: false };

  table.rows.forEach((cells, index) => {
    const line = index + 2;
    const date = parseDate(cells[mapping.date as number] ?? "", dateFormat);
    if (date === null) {
      skipped++;
      return;
    }
    const amount = mapping.amount === null ? 0 : parseNumber(cells[mapping.amount] ?? "");
    const count = mapping.count === null ? 1 : parseNumber(cells[mapping.count] ?? "");
    if (amount === null || count === null || amount < 0 || count < 0) {
      problemLines.push(line);
      return;
    }
    const day = byDate.get(date) ?? { sales: 0, revenue: 0 };
    day.sales += Math.round(count);
    day.revenue += amount;
    byDate.set(date, day);
  });

  const rows = [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, day]) => ({ periodFrom: date, periodTo: date, sales: day.sales, revenue: money(day.revenue) }));
  return { rows, skipped, problemLines, tooMany: rows.length > MAX_IMPORT_ROWS };
}
