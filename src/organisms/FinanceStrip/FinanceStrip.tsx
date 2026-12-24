import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { financeGoalQueryKey, getFinanceGoal, saveFinanceGoal } from "../../api/financeGoal";
import { Panel } from "../../molecules/Panel/Panel";
import type { FinanceSummary } from "../../api/dashboard";
import { useLocale } from "../../i18n/useLocale";
import styles from "./FinanceStrip.module.css";

const CURRENCY_FORMAT = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 });

const COLOR_VAR: Record<string, string> = {
  brand: "var(--brand-400)",
  info: "var(--info)",
  gold: "var(--gold-500)",
};

/** «Ціль на місяць»: the income to aim for and the share of income set aside for tax. */
function GoalEditor({ onDone }: { onDone: () => void }) {
  const { t } = useLocale();
  const copy = t.financeStrip.goal;
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: financeGoalQueryKey, queryFn: getFinanceGoal });
  const [revenue, setRevenue] = useState<string | null>(null);
  const [tax, setTax] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: saveFinanceGoal,
    onSuccess: async (goal) => {
      queryClient.setQueryData(financeGoalQueryKey, goal);
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onDone();
    },
  });
  const revenueValue = revenue ?? (data?.revenueGoal != null ? String(data.revenueGoal) : "");
  const taxValue = tax ?? (data?.taxPercent != null ? String(data.taxPercent) : "");
  const revenueNumber = Number(revenueValue.replace(/\s/g, ""));
  const taxNumber = taxValue.trim() === "" ? null : Number(taxValue.replace(",", "."));
  const valid =
    revenueValue.trim() !== "" &&
    Number.isFinite(revenueNumber) &&
    revenueNumber >= 0 &&
    (taxNumber === null || (Number.isFinite(taxNumber) && taxNumber >= 0 && taxNumber <= 100));

  return (
    <form
      className={styles.goalForm}
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) save.mutate({ revenueGoal: revenueNumber, taxPercent: taxNumber });
      }}
    >
      <label>
        <span>{copy.revenue}</span>
        <input
          type="text"
          inputMode="numeric"
          disabled={isLoading}
          value={revenueValue}
          placeholder="100000"
          onChange={(event) => setRevenue(event.target.value)}
        />
      </label>
      <label>
        <span>{copy.tax}</span>
        <input
          type="text"
          inputMode="decimal"
          disabled={isLoading}
          value={taxValue}
          placeholder="5"
          onChange={(event) => setTax(event.target.value)}
        />
      </label>
      <p className={styles.goalHint}>{copy.note}</p>
      {save.isError && <p className={styles.goalError}>{copy.error}</p>}
      <div className={styles.goalActions}>
        <button type="button" className={styles.goalBtn} onClick={onDone}>
          {copy.cancel}
        </button>
        <button type="submit" className={styles.goalSave} disabled={!valid || save.isPending}>
          {copy.save}
        </button>
      </div>
    </form>
  );
}

/** Empty `rows` means the current role has no finance access — FR-09/FR-03 RBAC, enforced server-side. */
export function FinanceStrip({ summary }: { summary: FinanceSummary }) {
  const { t } = useLocale();
  const isPersonal = summary.scope === "PERSONAL";
  const [editing, setEditing] = useState(false);
  return (
    <Panel className={styles.panel}>
      <div className={styles.head}>
        <div className={styles.title}>
          {isPersonal ? t.financeStrip.personalTitle : t.financeStrip.title}
        </div>
        {!isPersonal && !editing && (
          <button type="button" className={styles.goalBtn} onClick={() => setEditing(true)}>
            {t.financeStrip.goal.open}
          </button>
        )}
      </div>
      {editing && <GoalEditor onDone={() => setEditing(false)} />}
      {!isPersonal && !editing && summary.goalSet === false && (
        <p className={styles.goalHint}>{t.financeStrip.goal.hint}</p>
      )}
      {summary.rows.length === 0 ? (
        <div className={styles.empty}>
          {isPersonal ? t.financeStrip.personalEmpty : t.financeStrip.noAccess}
        </div>
      ) : (
        summary.rows.map((row) => (
          <div className={styles.row} key={row.label}>
            <div className={styles.label}>
              <span>{row.label}</span>
              <b>
                ₴{CURRENCY_FORMAT.format(row.amount)}
                {row.target ? (
                  <span className={styles.target}> / ₴{CURRENCY_FORMAT.format(row.target)}</span>
                ) : null}
              </b>
            </div>
            <div className={styles.track}>
              <div
                className={styles.fill}
                style={{ width: `${row.percentOfGoal}%`, background: COLOR_VAR[row.colorRole] }}
              />
            </div>
          </div>
        ))
      )}
    </Panel>
  );
}
