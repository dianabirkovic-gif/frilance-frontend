import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getTaxProfile,
  setTaxStatus,
  taxProfileQueryKey,
  type TaxSchedule,
  type TaxStatus,
} from "../../api/tax";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { Panel } from "../../molecules/Panel/Panel";
import { formatDayMonth } from "../../utils/calendarDays";
import styles from "./TaxPanel.module.css";

const MONEY = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 2 });
const STATUSES: TaxStatus[] = ["FOP2", "FOP3", "FOP3_VAT", "OTHER"];

/**
 * «Податки» in «Фінанси» (Diana, Dec 24): the owner picks ФОП group 2 or 3, and Vedy works out this
 * month's single tax, military levy and ЄСВ, shows how much of the year's limit is used and what falls
 * due next. A helper, not an accountant; the panel says so.
 */
export function TaxPanel() {
  const { t } = useLocale();
  const copy = t.taxPanel;
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: taxProfileQueryKey, queryFn: getTaxProfile });
  const save = useMutation({
    mutationFn: ({ status, schedule }: { status: TaxStatus | null; schedule?: TaxSchedule }) =>
      setTaxStatus(status, schedule),
    onSuccess: async (profile) => {
      queryClient.setQueryData(taxProfileQueryKey, profile);
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      // The overview and the finance page show the new reserve; this panel already has its answer.
      await queryClient.invalidateQueries({
        queryKey: ["finance"],
        predicate: (query) => query.queryKey[1] !== taxProfileQueryKey[1],
      });
    },
  });

  const fop = data?.status && data.status !== "OTHER";
  const limitState =
    (data?.limitPercent ?? 0) >= 100 ? "over" : (data?.limitPercent ?? 0) >= 90 ? "near" : "ok";

  return (
    <Panel className={styles.panel}>
      <div className={styles.head}>
        <h2 className={styles.title}>{copy.title}</h2>
        <label className={styles.status}>
          <span>{copy.statusLabel}</span>
          <select
            value={data?.status ?? ""}
            disabled={isLoading || save.isPending}
            onChange={(event) =>
              save.mutate({ status: (event.target.value || null) as TaxStatus | null })
            }
          >
            <option value="">{copy.notChosen}</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {copy.status[status]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {fop && data && (
        <label className={styles.status}>
          <span>{copy.scheduleLabel}</span>
          <select
            value={data.schedule}
            disabled={save.isPending}
            onChange={(event) =>
              save.mutate({ status: data.status, schedule: event.target.value as TaxSchedule })
            }
          >
            <option value="MONTHLY">{copy.schedule.MONTHLY}</option>
            <option value="QUARTERLY">{copy.schedule.QUARTERLY}</option>
          </select>
        </label>
      )}

      {!data?.status && <p className={styles.note}>{copy.pick}</p>}
      {data?.status === "OTHER" && <p className={styles.note}>{copy.other}</p>}
      {save.isError && <p className={styles.error}>{copy.error}</p>}

      {fop && data && (
        <>
          <dl className={styles.month}>
            <div>
              <dt>{copy.singleTax}</dt>
              <dd>{MONEY.format(data.singleTax ?? 0)} ₴</dd>
            </div>
            <div>
              <dt>{copy.militaryLevy}</dt>
              <dd>{MONEY.format(data.militaryLevy ?? 0)} ₴</dd>
            </div>
            <div>
              <dt>{copy.esv}</dt>
              <dd>{MONEY.format(data.esv ?? 0)} ₴</dd>
            </div>
            <div className={styles.total}>
              <dt>{copy.total}</dt>
              <dd>{MONEY.format(data.total ?? 0)} ₴</dd>
            </div>
          </dl>
          {data.status !== "FOP2" && <p className={styles.note}>{copy.group3Note}</p>}
          <p className={styles.note}>{copy.reserveNote}</p>
          <p className={styles.note}>
            {data.status === "FOP2" ? copy.reportsNote.FOP2 : copy.reportsNote.FOP3}
          </p>

          {data.yearLimit != null && (
            <div className={styles.limit}>
              <div className={styles.limitLabel}>
                <span>{copy.yearIncome}</span>
                <b>
                  {MONEY.format(data.yearIncome ?? 0)} / {MONEY.format(data.yearLimit)} ₴
                </b>
              </div>
              <div className={styles.track}>
                <div
                  className={`${styles.fill} ${styles[limitState]}`}
                  style={{ width: `${Math.min(data.limitPercent ?? 0, 100)}%` }}
                />
              </div>
              {limitState !== "ok" && <p className={styles.warn}>{copy.limitWarning}</p>}
            </div>
          )}

          {data.deadlines.length > 0 && (
            <div>
              <h3 className={styles.subTitle}>{copy.next}</h3>
              <ul className={styles.deadlines}>
                {data.deadlines.slice(0, 4).map((deadline) => (
                  <li key={`${deadline.date}-${deadline.what}`}>
                    <span className={styles.date}>
                      {formatDayMonth(deadline.date, t.calendar.monthsShort)}
                    </span>
                    <span className={styles.what}>{deadline.what}</span>
                    {deadline.amount ? <b>{MONEY.format(deadline.amount)} ₴</b> : null}
                  </li>
                ))}
              </ul>
              <p className={styles.note}>{copy.reminders}</p>
            </div>
          )}
        </>
      )}

      <p className={styles.disclaimer}>
        {interpolate(copy.disclaimerTemplate, { year: new Date().getFullYear() })}
      </p>
    </Panel>
  );
}
