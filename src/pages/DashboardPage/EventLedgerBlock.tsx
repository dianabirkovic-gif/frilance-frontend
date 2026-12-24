import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getEventLedger, type LedgerEntry } from "../../api/dashboard";
import { useLocale } from "../../i18n/useLocale";
import { EventLedger } from "../../organisms/EventLedger/EventLedger";
import { monthOf, monthTitle, shiftMonth } from "../../utils/calendarDays";
import styles from "./DashboardPage.module.css";

/**
 * «Реєстр подій» one month at a time (Diana, Dec 24): the overview already brings this month's
 * entries; any other month is fetched when someone steps to it.
 */
export function EventLedgerBlock({
  current,
  onAdd,
  onDelete,
}: {
  current: LedgerEntry[];
  onAdd: () => void;
  onDelete: (id: string) => void;
}) {
  const { t, locale } = useLocale();
  const thisMonth = monthOf(new Date());
  const [month, setMonth] = useState(thisMonth);
  const other = useQuery({
    queryKey: ["dashboard", "events", month],
    queryFn: () => getEventLedger(month),
    enabled: month !== thisMonth,
  });
  const entries = month === thisMonth ? current : (other.data ?? []);

  const nav = (
    <div className={styles.ledgerNav}>
      <button
        type="button"
        aria-label={t.eventLedger.prevMonth}
        onClick={() => setMonth(shiftMonth(month, -1))}
      >
        ‹
      </button>
      <span>{monthTitle(month, locale)}</span>
      <button
        type="button"
        aria-label={t.eventLedger.nextMonth}
        onClick={() => setMonth(shiftMonth(month, 1))}
      >
        ›
      </button>
    </div>
  );

  return (
    <EventLedger
      entries={entries}
      monthNav={nav}
      loading={month !== thisMonth && other.isLoading}
      onAdd={onAdd}
      onDelete={onDelete}
    />
  );
}
