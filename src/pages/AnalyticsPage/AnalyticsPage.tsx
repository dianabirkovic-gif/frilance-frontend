import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  contentAnalyticsQueryKey,
  getContentAnalytics,
  type ContentCounts,
} from "../../api/analytics";
import { getClients } from "../../api/clients";
import type { PostType } from "../../api/contentPlan";
import { analyticsQueryKey, getAnalytics } from "../../api/targetAds";
import { useAuth } from "../../hooks/useAuth";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { formatCount } from "../../utils/adMetrics";
import { monthOf, monthRange, monthTitle, shiftMonth } from "../../utils/calendarDays";
import { formatMoney } from "../../utils/money";
import styles from "./AnalyticsPage.module.css";

/** Stars with one decimal at most: «2,5». */
function formatRating(value: number): string {
  return new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 1 }).format(value);
}

/**
 * «Аналітика» (Diana, Dec 29): one month of content and ads side by side, for one
 * client or all. Content comes from the posts and the client's answers; ads from
 * the statistics entered under «Таргет» (shown only to those who see Таргет).
 */
export function AnalyticsPage() {
  const { t, locale } = useLocale();
  const copy = t.analyticsPage;
  const { canView } = useAuth();
  const [month, setMonth] = useState(() => monthOf(new Date()));
  const [clientId, setClientId] = useState<string | null>(null);
  const range = monthRange(month);

  usePageFab(null);
  usePageHeader({ title: copy.title, subtitle: monthTitle(month, locale) });

  const clients = useQuery({ queryKey: ["clients"], queryFn: getClients });
  const content = useQuery({
    queryKey: contentAnalyticsQueryKey(month, clientId),
    queryFn: () => getContentAnalytics(month, clientId),
  });
  const seeAds = canView("TARGET");
  const ads = useQuery({
    queryKey: analyticsQueryKey(clientId, range.from, range.to),
    queryFn: () => getAnalytics(clientId, range.from, range.to),
    enabled: seeAds,
  });

  const reportLink = `/reports?month=${month}${clientId ? `&client=${clientId}` : ""}`;

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.monthBar}>
          <button
            type="button"
            className={styles.arrow}
            aria-label={copy.prevMonth}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            ‹
          </button>
          <span className={styles.month}>{monthTitle(month, locale)}</span>
          <button
            type="button"
            className={styles.arrow}
            aria-label={copy.nextMonth}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            ›
          </button>
        </div>
        <label className={styles.select}>
          <span className={styles.srOnly}>{copy.clientLabel}</span>
          <select
            aria-label={copy.clientLabel}
            value={clientId ?? ""}
            onChange={(event) => setClientId(event.target.value || null)}
          >
            <option value="">{copy.allClients}</option>
            {(clients.data ?? [])
              .filter((client) => client.status !== "ARCHIVED")
              .map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
          </select>
        </label>
        <span className={styles.spacer} />
        <Link className={styles.primary} to={reportLink}>
          {copy.reportButton}
        </Link>
      </div>

      <section className={styles.panel} aria-labelledby="analytics-content">
        <h2 id="analytics-content" className={styles.panelTitle}>
          {copy.contentTitle}
        </h2>
        {content.isLoading ? (
          <p className={styles.muted}>{copy.loading}</p>
        ) : content.isError || !content.data ? (
          <p className={styles.muted}>
            {copy.loadError}{" "}
            <button type="button" className={styles.link} onClick={() => content.refetch()}>
              {copy.retry}
            </button>
          </p>
        ) : content.data.totals.planned === 0 ? (
          <p className={styles.muted}>{copy.emptyContent}</p>
        ) : (
          <>
            <Tiles counts={content.data.totals} />
            {Object.keys(content.data.byType).length > 0 && (
              <div className={styles.chips} aria-label={copy.byFormat}>
                <span className={styles.chipsLabel}>{copy.byFormat}:</span>
                {Object.entries(content.data.byType).map(([type, count]) => (
                  <span key={type} className={styles.chip}>
                    {t.postType[type as PostType] ?? type} · {count}
                  </span>
                ))}
              </div>
            )}
            {!clientId && content.data.byClient.length > 1 && (
              <table className={styles.table}>
                <caption className={styles.caption}>{copy.byClient}</caption>
                <thead>
                  <tr>
                    <th>{copy.clientColumn}</th>
                    <th>{copy.planned}</th>
                    <th>{copy.published}</th>
                    <th>{copy.approvedFirstTime}</th>
                    <th>{copy.averageRating}</th>
                  </tr>
                </thead>
                <tbody>
                  {content.data.byClient.map((row) => (
                    <tr key={row.clientId}>
                      <td>{row.clientName}</td>
                      <td>{row.counts.planned}</td>
                      <td>{row.counts.published}</td>
                      <td>{firstTime(row.counts, copy)}</td>
                      <td>
                        {row.counts.averageRating === null
                          ? "—"
                          : formatRating(row.counts.averageRating)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </section>

      {seeAds && (
        <section className={styles.panel} aria-labelledby="analytics-ads">
          <h2 id="analytics-ads" className={styles.panelTitle}>
            {copy.adsTitle}
          </h2>
          {ads.isLoading ? (
            <p className={styles.muted}>{copy.loading}</p>
          ) : !ads.data || ads.data.byCampaign.length === 0 ? (
            <p className={styles.muted}>{copy.adsEmpty}</p>
          ) : (
            <div className={styles.tiles}>
              <Tile label={copy.spend} value={formatMoney(ads.data.totals.spend)} />
              <Tile label={copy.leads} value={formatCount(ads.data.totals.leads)} />
              <Tile
                label={copy.cpl}
                value={ads.data.totals.cpl === null ? "—" : formatMoney(ads.data.totals.cpl)}
              />
              <Tile label={copy.sales} value={formatCount(ads.data.totals.sales)} />
            </div>
          )}
          <Link className={styles.link} to="/target">
            {copy.adsMore}
          </Link>
        </section>
      )}
    </div>
  );
}

function firstTime(
  counts: ContentCounts,
  copy: ReturnType<typeof useLocale>["t"]["analyticsPage"],
): string {
  return counts.sentToClient === 0
    ? "—"
    : interpolate(copy.approvedFirstTimeTemplate, {
        count: counts.approvedFirstTime,
        sent: counts.sentToClient,
      });
}

function Tiles({ counts }: { counts: ContentCounts }) {
  const { t } = useLocale();
  const copy = t.analyticsPage;
  return (
    <div className={styles.tiles}>
      <Tile
        label={copy.planned}
        value={String(counts.planned)}
        note={`${copy.inWork}: ${counts.inWork}`}
      />
      <Tile label={copy.published} value={String(counts.published)} />
      <Tile
        label={copy.approvedFirstTime}
        value={firstTime(counts, copy)}
        note={
          counts.sentToClient === 0 ? copy.notSentYet : `${copy.withChanges}: ${counts.withChanges}`
        }
      />
      <Tile
        label={copy.averageRating}
        value={counts.averageRating === null ? "—" : `${formatRating(counts.averageRating)} / 3`}
        note={counts.averageRating === null ? copy.noRating : undefined}
      />
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className={styles.tile}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue}>{value}</div>
      {note && <div className={styles.tileNote}>{note}</div>}
    </div>
  );
}
