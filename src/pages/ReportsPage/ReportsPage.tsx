import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { contentAnalyticsQueryKey, getContentAnalytics } from "../../api/analytics";
import { getClients } from "../../api/clients";
import { analyticsQueryKey, getAnalytics } from "../../api/targetAds";
import { useAuth } from "../../hooks/useAuth";
import { useLocale } from "../../i18n/useLocale";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { monthOf, monthRange, monthTitle, shiftMonth } from "../../utils/calendarDays";
import { downloadPdf } from "../../utils/downloadPdf";
import {
  buildMonthlyReportPdf,
  hasMonthlyReportData,
  monthlyReportPdfFilename,
} from "../../utils/monthlyReportPdf/buildMonthlyReportPdf";
import styles from "../AnalyticsPage/AnalyticsPage.module.css";

/**
 * «Звіти» (Diana, Dec 29): the monthly report a client gets as a PDF — what was
 * published and how the ads did. Invoices stay in «Фінанси». The data is read
 * fresh on the press, since the file leaves the building.
 */
export function ReportsPage() {
  const { t, locale } = useLocale();
  const copy = t.reportsPage;
  const { canView } = useAuth();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const [clientId, setClientId] = useState(params.get("client") ?? "");
  const [month, setMonth] = useState(() => {
    const asked = params.get("month");
    return asked && /^\d{4}-\d{2}$/.test(asked) ? asked : monthOf(new Date());
  });
  const [state, setState] = useState<"idle" | "busy" | "error" | "empty">("idle");

  usePageFab(null);
  usePageHeader({ title: copy.title, subtitle: "" });

  const clients = useQuery({ queryKey: ["clients"], queryFn: getClients });
  const active = (clients.data ?? []).filter((client) => client.status !== "ARCHIVED");
  const client = active.find((candidate) => candidate.id === clientId);
  const seeAds = canView("TARGET");

  async function download() {
    if (!client) return;
    setState("busy");
    try {
      const range = monthRange(month);
      const [content, ads] = await Promise.all([
        queryClient.fetchQuery({
          queryKey: contentAnalyticsQueryKey(month, client.id),
          queryFn: () => getContentAnalytics(month, client.id),
          staleTime: 0,
        }),
        seeAds
          ? queryClient.fetchQuery({
              queryKey: analyticsQueryKey(client.id, range.from, range.to),
              queryFn: () => getAnalytics(client.id, range.from, range.to),
              staleTime: 0,
            })
          : Promise.resolve(null),
      ]);
      if (!hasMonthlyReportData(content, ads)) {
        setState("empty");
        return;
      }
      await downloadPdf(
        buildMonthlyReportPdf({
          clientName: client.name,
          month,
          monthLabel: monthTitle(month, locale),
          content,
          ads,
          generatedAt: new Date(),
          t,
        }),
        monthlyReportPdfFilename(client.name, month),
      );
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.panel}>
        <p className={styles.muted}>{copy.intro}</p>
        {clients.data && active.length === 0 ? (
          <p className={styles.muted}>{copy.noClients}</p>
        ) : (
          <>
            <div className={styles.toolbar}>
              <label className={styles.select}>
                <span className={styles.srOnly}>{copy.clientLabel}</span>
                <select
                  aria-label={copy.clientLabel}
                  value={clientId}
                  onChange={(event) => {
                    setClientId(event.target.value);
                    setState("idle");
                  }}
                >
                  <option value="">{copy.pickClient}</option>
                  {active.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className={styles.monthBar} role="group" aria-label={copy.monthLabel}>
                <button
                  type="button"
                  className={styles.arrow}
                  aria-label={t.analyticsPage.prevMonth}
                  onClick={() => {
                    setMonth(shiftMonth(month, -1));
                    setState("idle");
                  }}
                >
                  ‹
                </button>
                <span className={styles.month}>{monthTitle(month, locale)}</span>
                <button
                  type="button"
                  className={styles.arrow}
                  aria-label={t.analyticsPage.nextMonth}
                  onClick={() => {
                    setMonth(shiftMonth(month, 1));
                    setState("idle");
                  }}
                >
                  ›
                </button>
              </div>
            </div>
            <div className={styles.muted}>
              {copy.includes}
              <ul>
                <li>{copy.includesContent}</li>
                {seeAds && <li>{copy.includesAds}</li>}
              </ul>
            </div>
            {state === "empty" && <p className={styles.muted}>{copy.nothing}</p>}
            {state === "error" && (
              <p className={styles.muted} role="alert">
                {copy.error}
              </p>
            )}
            <div>
              <button
                type="button"
                className={styles.primary}
                disabled={!client || state === "busy"}
                onClick={download}
              >
                {state === "busy" ? copy.preparing : copy.download}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
