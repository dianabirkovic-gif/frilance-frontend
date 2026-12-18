import type { Dictionary } from "../../i18n/dictionary";
import { interpolate } from "../../i18n/interpolate";
import { pluralForm } from "../../utils/plural";

/** Days from `from` to `to`, both counted: 1 Nov — 30 Nov is 30 days. */
export function daysInPeriod(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

/** "1.11.2026 — 30.11.2026 · 30 днів": the dates the ads ran for a funnel verdict. */
export function funnelPeriodText(from: string, to: string, t: Dictionary, locale: string): string {
  const date = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(locale);
  const count = daysInPeriod(from, to);
  return interpolate(t.campaignsTab.funnelPeriodTemplate, {
    from: date(from),
    to: date(to),
    days: interpolate(pluralForm(count, t.campaignsTab.funnelDays, locale), { count }),
  });
}
