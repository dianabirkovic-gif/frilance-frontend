import type { FinanceEntry } from "../../api/finance";
import { useLocale } from "../../i18n/useLocale";
import { formatDayMonth } from "../../utils/calendarDays";
import { formatMoney } from "../../utils/money";
import { lineWho } from "./projects";
import styles from "./FinanceProjects.module.css";

/**
 * «Очікує оплати»: who still owes the agency and whom the agency still has to
 * pay, this month's and anything overdue from before.
 */
export function PendingPayments({
  entries,
  onOpen,
}: {
  entries: FinanceEntry[];
  onOpen: (entry: FinanceEntry) => void;
}) {
  const { t } = useLocale();
  const copy = t.financeProjects;
  const pending = entries.filter((entry) => entry.paymentStatus !== "PAID");
  const owedToUs = pending.filter((entry) => entry.direction === "IN");
  const weOwe = pending.filter((entry) => entry.direction === "OUT");

  return (
    <section className={styles.section} aria-labelledby="pending-title">
      <h2 id="pending-title" className={styles.title}>
        {copy.pendingTitle}
      </h2>
      <div className={styles.pendingBox}>
        {pending.length === 0 && <p className={styles.empty}>{copy.nothingPending}</p>}
        {owedToUs.length > 0 && (
          <PendingGroup title={copy.owedToUs} entries={owedToUs} onOpen={onOpen} />
        )}
        {weOwe.length > 0 && <PendingGroup title={copy.weOwe} entries={weOwe} onOpen={onOpen} />}
      </div>
    </section>
  );
}

function PendingGroup({
  title,
  entries: rows,
  onOpen: open,
}: {
  title: string;
  entries: FinanceEntry[];
  onOpen: (entry: FinanceEntry) => void;
}) {
  const { t } = useLocale();
  const copy = t.financeProjects;
  return (
    <div className={styles.pendingGroup}>
      <h3 className={styles.linesTitle}>{title}</h3>
      {rows.map((entry) => {
        const { who, what } = lineWho(entry);
        const project = entry.clientName ?? copy.noClient;
        const details = [
          entry.direction === "IN" ? what : project,
          entry.direction === "IN" ? null : what,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <button
            key={entry.id}
            type="button"
            className={styles.pendingRow}
            onClick={() => open(entry)}
          >
            <span className={styles.pendingText}>
              <span className={styles.who}>{entry.direction === "IN" ? project : who}</span>
              {details && <span className={styles.what}>{details}</span>}
              {entry.dueDate && (
                <span className={entry.overdue ? `${styles.what} ${styles.overdue}` : styles.what}>
                  {formatDayMonth(entry.dueDate, t.calendar.monthsShort)}
                </span>
              )}
            </span>
            <span className={styles.amount}>{formatMoney(entry.amount)}</span>
          </button>
        );
      })}
    </div>
  );
}
