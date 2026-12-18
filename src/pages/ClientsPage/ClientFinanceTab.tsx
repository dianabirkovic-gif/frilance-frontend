import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { financeQueryKey, getFinance, type FinanceEntry } from "../../api/finance";
import { ChevronLeftIcon, ChevronRightIcon } from "../../atoms/icons/icons";
import { useAuth } from "../../hooks/useAuth";
import { useToday } from "../../hooks/useToday";
import { useLocale } from "../../i18n/useLocale";
import { formatDayMonth, monthOf, monthTitle, shiftMonth } from "../../utils/calendarDays";
import { formatMoney, formatSignedMoney } from "../../utils/money";
import planStyles from "./ClientContentPlanTab.module.css";
import styles from "./ClientFinanceTab.module.css";

/**
 * The client drawer's «Фінанси» tab: one month of this client's money, with
 * ‹ › to walk to any other month. Read-only, like the «Контент-план» tab
 * beside it — adding or marking a payment lives on the Фінанси module, where
 * the whole register is on screen.
 *
 * <p>It reads the same endpoint, under the same cache key, as the Фінанси
 * module filtered to this client, so a payment marked paid there is already
 * right here (the module's mutations invalidate the whole `finance` prefix).
 */
export function ClientFinanceTab({ clientId }: { clientId: string }) {
  const { t } = useLocale();
  // The money is the FINANCE section's data even though the drawer belongs to Clients.
  const canViewFinance = useAuth().canView("FINANCE");

  if (!canViewFinance) {
    return (
      <div className={planStyles.tab}>
        <div className={planStyles.empty}>{t.clientFinanceTab.noAccess}</div>
      </div>
    );
  }

  return <MonthFinance clientId={clientId} />;
}

function MonthFinance({ clientId }: { clientId: string }) {
  const { t, locale } = useLocale();
  const today = useToday();
  const [month, setMonth] = useState(() => monthOf(today));
  const query = useQuery({
    queryKey: financeQueryKey(month, clientId, null),
    queryFn: () => getFinance(month, clientId, null),
  });

  const entries: FinanceEntry[] = [...(query.data?.entries ?? [])]
    .filter((entry) => entry.clientId === clientId)
    .sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.title.localeCompare(b.title));
  const income = entries.filter((entry) => entry.direction === "IN");
  const received = income.filter((entry) => entry.paymentStatus === "PAID").reduce((sum, e) => sum + e.amount, 0);
  const awaiting = income.filter((entry) => entry.paymentStatus === "PENDING").reduce((sum, e) => sum + e.amount, 0);
  const overdue = income.filter((entry) => entry.overdue).reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className={planStyles.tab}>
      <div className={planStyles.monthNav}>
        <button
          type="button"
          className={planStyles.monthBtn}
          aria-label={t.clientFinanceTab.previousMonth}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeftIcon width={13} height={13} />
        </button>
        <span className={planStyles.monthLabel}>{monthTitle(month, locale)}</span>
        <button
          type="button"
          className={planStyles.monthBtn}
          aria-label={t.clientFinanceTab.nextMonth}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRightIcon width={13} height={13} />
        </button>
      </div>

      <div
        className={query.isFetching ? `${planStyles.viewport} ${planStyles.busy}` : planStyles.viewport}
        aria-busy={query.isFetching}
      >
        {query.isPending ? (
          <div className={planStyles.empty}>{t.clientFinanceTab.loading}</div>
        ) : query.isError ? (
          <div className={planStyles.empty}>
            <p>{t.clientFinanceTab.loadError}</p>
            <button type="button" className={planStyles.retry} onClick={() => void query.refetch()}>
              {t.clientFinanceTab.retry}
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className={planStyles.empty}>{t.clientFinanceTab.empty}</div>
        ) : (
          <>
            <dl className={styles.summary}>
              <div className={styles.stat}>
                <dt>{t.clientFinanceTab.received}</dt>
                <dd>{formatMoney(received)}</dd>
              </div>
              <div className={styles.stat}>
                <dt>{t.clientFinanceTab.awaiting}</dt>
                <dd>{formatMoney(awaiting)}</dd>
              </div>
              <div className={styles.stat}>
                <dt>{t.clientFinanceTab.overdue}</dt>
                <dd className={overdue > 0 ? styles.danger : undefined}>{formatMoney(overdue)}</dd>
              </div>
            </dl>
            <ul className={planStyles.list}>
              {entries.map((entry) => (
                <li key={entry.id} className={planStyles.row}>
                  <div className={planStyles.date}>
                    <span className={planStyles.day}>{formatDayMonth(entry.entryDate, t.calendar.monthsShort)}</span>
                  </div>
                  <div className={planStyles.text}>
                    <div className={planStyles.title}>{entry.title}</div>
                    <div className={planStyles.meta}>
                      {[t.financeEntryType[entry.type], entry.overdue ? t.clientFinanceTab.overdueMark : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <div className={styles.amountCol}>
                    <span className={entry.direction === "IN" ? styles.amountIn : styles.amountOut}>
                      {formatSignedMoney(entry.amount, entry.direction)}
                    </span>
                    <span
                      className={`${styles.statusChip} ${
                        entry.paymentStatus === "PAID" ? styles.paid : entry.overdue ? styles.late : styles.pending
                      }`}
                    >
                      {t.paymentStatus[entry.paymentStatus]}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
