import { Panel } from "../../molecules/Panel/Panel";
import type { LedgerEntry } from "../../api/dashboard";
import { useLocale } from "../../i18n/useLocale";
import { formatDayMonth } from "../../utils/calendarDays";
import styles from "./EventLedger.module.css";

const CURRENCY_FORMAT = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0, signDisplay: "always" });

function AmountCell({ entry }: { entry: LedgerEntry }) {
  if (entry.amount === null) return <span className={styles.amount}>—</span>;
  return <span className={styles.amount}>{CURRENCY_FORMAT.format(entry.amount)} ₴</span>;
}

/**
 * Same data rendered as a real `<table>` on desktop and a stacked row list
 * on mobile (DESIGN_SYSTEM.md 6: "real tables, not a card per row" applies
 * at desktop width; the mobile stack is the documented exception for small
 * screens). One component, CSS decides which markup variant shows.
 */
function todayInKyiv(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date());
}

export function EventLedger({
  entries,
  onAdd,
  onDelete,
}: {
  entries: LedgerEntry[];
  /** «+ Подія»; omitted, the button isn't shown. */
  onAdd?: () => void;
  /** Deletes an event someone added by hand. */
  onDelete?: (id: string) => void;
}) {
  const { t } = useLocale();
  const today = todayInKyiv();
  // Another day's entry says which day; today's shows the time alone.
  const when = (entry: LedgerEntry) =>
    entry.date && entry.date !== today
      ? `${formatDayMonth(entry.date, t.calendar.monthsShort)}, ${entry.time}`
      : entry.time;
  const tagLabel = (entry: LedgerEntry) =>
    entry.tag === "EVENT" && entry.kind ? t.eventLedger.kind[entry.kind] : t.eventLedger.tag[entry.tag];
  const deleteButton = (entry: LedgerEntry) =>
    entry.canDelete && entry.id && onDelete ? (
      <button
        type="button"
        className={styles.deleteBtn}
        aria-label={t.eventLedger.delete}
        title={t.eventLedger.delete}
        onClick={() => {
          if (window.confirm(t.eventLedger.deleteConfirm)) onDelete(entry.id as string);
        }}
      >
        ×
      </button>
    ) : null;
  return (
    <Panel flush className={styles.panel}>
      <div className={styles.head}>
        <div className={styles.title}>{t.eventLedger.title}</div>
        {onAdd && (
          <button type="button" className={styles.addBtn} onClick={onAdd}>
            {t.eventLedger.add}
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className={styles.empty}>{t.eventLedger.empty}</div>
      ) : (
        <>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t.eventLedger.headers.time}</th>
                <th>{t.eventLedger.headers.who}</th>
                <th>{t.eventLedger.headers.action}</th>
                <th>{t.eventLedger.headers.type}</th>
                <th className={styles.amountHeader}>{t.eventLedger.headers.amount}</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, index) => (
                <tr key={entry.id ?? index}>
                  <td className={styles.time}>{when(entry)}</td>
                  <td className={styles.actor}>
                    <span className={styles.actorAvatar}>{entry.actorInitials}</span>
                    {entry.actorName}
                  </td>
                  <td>{entry.description}</td>
                  <td>
                    <span className={`${styles.tag} ${styles[entry.tag.toLowerCase()]}`}>{tagLabel(entry)}</span>
                  </td>
                  <td className={styles.amountCell}>
                    {entry.tag === "EVENT" ? deleteButton(entry) : <AmountCell entry={entry} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className={styles.mobileList}>
            {entries.map((entry, index) => (
              <li className={styles.mobileRow} key={entry.id ?? index}>
                <span className={styles.actorAvatar}>{entry.actorInitials}</span>
                <div className={styles.mobileBody}>
                  <div className={styles.mobileLine1}>
                    <b>{entry.actorName}</b> {entry.description}
                  </div>
                  <div className={styles.mobileLine2}>
                    <span className={styles.time}>{when(entry)}</span>
                    <span className={`${styles.tag} ${styles[entry.tag.toLowerCase()]}`}>{tagLabel(entry)}</span>
                  </div>
                </div>
                {entry.tag === "EVENT" ? deleteButton(entry) : <AmountCell entry={entry} />}
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
