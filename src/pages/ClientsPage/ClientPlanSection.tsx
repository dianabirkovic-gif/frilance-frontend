import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CLIENT_STAGE_ORDER,
  clientPlanQueryKey,
  getClientPlan,
  markClientMonthItem,
  updateClientPackage,
  updateClientStage,
  type ClientMonthItem,
  type ClientPackage,
  type ClientPackagePayload,
  type ClientPlan,
  type ClientStage,
  type MonthItemKey,
  type PaymentTerms,
} from "../../api/clients";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import styles from "./ClientPlanSection.module.css";

const TERMS: PaymentTerms[] = ["ADVANCE", "SPLIT", "POSTPAID"];
const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);
const MONEY = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 });

interface ClientPlanSectionProps {
  clientId: string;
  /** The owner: moves the client along the path and edits the package. */
  canManage: boolean;
  /** The Clients edit grant: ticks the month's items. */
  canEdit: boolean;
}

/**
 * The top of the client card: the client's path (walked once), their package (filled once,
 * changed any time) and the current month of work, whose checklist the server builds from the
 * package. A client's month runs from their own start day, e.g. the 20th to the 19th.
 */
export function ClientPlanSection({ clientId, canManage, canEdit }: ClientPlanSectionProps) {
  const { t } = useLocale();
  const copy = t.clientPlan;
  const queryClient = useQueryClient();
  const [saveError, setSaveError] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: clientPlanQueryKey(clientId),
    queryFn: () => getClientPlan(clientId),
  });

  function onSaved(plan: ClientPlan) {
    setSaveError(false);
    queryClient.setQueryData(clientPlanQueryKey(clientId), plan);
    // The card's header and the list show the stage and the monthly amount.
    return queryClient.invalidateQueries({ queryKey: ["clients"] });
  }

  const stage = useMutation({
    mutationFn: (next: ClientStage) => updateClientStage(clientId, next),
    onSuccess: onSaved,
    onError: () => setSaveError(true),
  });
  const mark = useMutation({
    mutationFn: ({ key, done }: { key: MonthItemKey; done: boolean }) => markClientMonthItem(clientId, key, done),
    onSuccess: onSaved,
    onError: () => setSaveError(true),
  });

  if (isLoading) {
    return <p className={styles.state}>{copy.loading}</p>;
  }
  if (isError || !data) {
    return (
      <p className={styles.state}>
        {copy.loadError}{" "}
        <button type="button" className={styles.link} onClick={() => refetch()}>
          {copy.retry}
        </button>
      </p>
    );
  }

  return (
    <div className={styles.section}>
      {saveError && (
        <p className={styles.error} role="alert">
          {copy.saveError}
        </p>
      )}
      <PathBlock
        current={data.stage}
        canManage={canManage}
        busy={stage.isPending}
        onPick={(next) => stage.mutate(next)}
      />
      <PackageBlock clientId={clientId} pkg={data.pkg} canManage={canManage} onSaved={onSaved} />
      <MonthBlock
        plan={data}
        canEdit={canEdit}
        busy={mark.isPending}
        onToggle={(item) => mark.mutate({ key: item.key, done: !item.done })}
      />
    </div>
  );
}

function PathBlock({
  current,
  canManage,
  busy,
  onPick,
}: {
  current: ClientStage;
  canManage: boolean;
  busy: boolean;
  onPick: (stage: ClientStage) => void;
}) {
  const { t } = useLocale();
  const copy = t.clientPlan;
  const currentIndex = CLIENT_STAGE_ORDER.indexOf(current);
  return (
    <section className={styles.block}>
      <h3 className={styles.title}>{copy.pathTitle}</h3>
      <ol className={styles.path}>
        {CLIENT_STAGE_ORDER.map((value, index) => {
          const state = index < currentIndex ? styles.done : index === currentIndex ? styles.now : styles.next;
          const content = (
            <>
              <span className={`${styles.dot} ${state}`} aria-hidden="true">
                {index < currentIndex ? "✓" : index === currentIndex ? "•" : ""}
              </span>
              <span className={styles.stepText}>
                <span className={index === currentIndex ? styles.stepNameNow : styles.stepName}>
                  {t.clientStage[value]}
                </span>
                <span className={styles.hint}>{copy.stageHints[value]}</span>
              </span>
            </>
          );
          return (
            <li key={value}>
              {canManage ? (
                <button
                  type="button"
                  className={styles.step}
                  aria-current={index === currentIndex ? "step" : undefined}
                  disabled={busy || index === currentIndex}
                  onClick={() => onPick(value)}
                >
                  {content}
                </button>
              ) : (
                <div className={styles.step} aria-current={index === currentIndex ? "step" : undefined}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className={styles.hint}>{canManage ? copy.pathHint : copy.pathHintReadOnly}</p>
    </section>
  );
}

function toPayload(pkg: ClientPackage): ClientPackagePayload {
  return {
    smm: pkg.smm,
    shoot: pkg.shoot,
    target: pkg.target,
    postsPerMonth: pkg.postsPerMonth,
    storiesPerMonth: pkg.storiesPerMonth,
    reelsPerMonth: pkg.reelsPerMonth,
    paymentTerms: pkg.paymentTerms ?? "ADVANCE",
    cycleStartDay: pkg.cycleStartDay,
    monthlyAmount: pkg.monthlyAmount,
  };
}

function numberOrNull(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function PackageBlock({
  clientId,
  pkg,
  canManage,
  onSaved,
}: {
  clientId: string;
  pkg: ClientPackage;
  canManage: boolean;
  onSaved: (plan: ClientPlan) => unknown;
}) {
  const { t } = useLocale();
  const copy = t.clientPlan;
  const [draft, setDraft] = useState<ClientPackagePayload | null>(null);
  const [error, setError] = useState(false);
  const save = useMutation({
    mutationFn: (payload: ClientPackagePayload) => updateClientPackage(clientId, payload),
    onSuccess: async (plan) => {
      setError(false);
      setDraft(null);
      await onSaved(plan);
    },
    onError: () => setError(true),
  });

  const services = (["smm", "shoot", "target"] as const).filter((key) => pkg[key]);
  const counts = [
    { value: pkg.postsPerMonth, label: copy.posts },
    { value: pkg.storiesPerMonth, label: copy.stories },
    { value: pkg.reelsPerMonth, label: copy.reels },
  ];

  if (draft) {
    const set = (patch: Partial<ClientPackagePayload>) => setDraft({ ...draft, ...patch });
    return (
      <section className={styles.block}>
        <h3 className={styles.title}>{copy.packageTitle}</h3>
        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>{copy.services}</legend>
          <div className={styles.chips}>
            {(["smm", "shoot", "target"] as const).map((key) => (
              <label key={key} className={styles.check}>
                <input type="checkbox" checked={draft[key]} onChange={(event) => set({ [key]: event.target.checked })} />
                {copy.serviceLabels[key]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>{copy.contentTitle}</legend>
          <div className={styles.counts}>
            {(
              [
                ["postsPerMonth", copy.posts],
                ["storiesPerMonth", copy.stories],
                ["reelsPerMonth", copy.reels],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className={styles.count}>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className={styles.input}
                  value={draft[key] ?? ""}
                  onChange={(event) => set({ [key]: numberOrNull(event.target.value) })}
                />
                <span className={styles.hint}>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className={styles.field}>
          <span className={styles.label}>{copy.cycleLabel}</span>
          <select
            className={styles.input}
            value={draft.cycleStartDay}
            onChange={(event) => set({ cycleStartDay: Number(event.target.value) })}
          >
            {DAYS.map((day) => (
              <option key={day} value={day}>
                {interpolate(copy.cycleOption, { day: String(day) })}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{copy.amountLabel}</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            className={styles.input}
            value={draft.monthlyAmount ?? ""}
            onChange={(event) => set({ monthlyAmount: numberOrNull(event.target.value) })}
          />
        </label>
        <fieldset className={styles.fieldset}>
          <legend className={styles.label}>{copy.paymentTitle}</legend>
          {TERMS.map((terms) => (
            <label key={terms} className={styles.radio}>
              <input
                type="radio"
                name={`terms-${clientId}`}
                checked={draft.paymentTerms === terms}
                onChange={() => set({ paymentTerms: terms })}
              />
              <span className={styles.stepText}>
                <span className={styles.stepName}>{copy.terms[terms]}</span>
                <span className={styles.hint}>{copy.termsHints[terms]}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {error && (
          <p className={styles.error} role="alert">
            {copy.saveError}
          </p>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => setDraft(null)}>
            {copy.cancel}
          </button>
          <button
            type="button"
            className={styles.primary}
            disabled={save.isPending}
            onClick={() => save.mutate(draft)}
          >
            {copy.save}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.block}>
      <div className={styles.titleRow}>
        <h3 className={styles.title}>{copy.packageTitle}</h3>
        {canManage && (
          <button type="button" className={styles.link} onClick={() => setDraft(toPayload(pkg))}>
            {copy.edit}
          </button>
        )}
      </div>
      <div className={styles.chips}>
        {services.length === 0 ? (
          <span className={styles.hint}>{copy.noServices}</span>
        ) : (
          services.map((key) => (
            <span key={key} className={styles.chip}>
              {copy.serviceLabels[key]}
            </span>
          ))
        )}
      </div>
      <div className={styles.counts}>
        {counts.map((count) => (
          <div key={count.label} className={styles.countBox}>
            <span className={styles.countValue}>{count.value ?? "—"}</span>
            <span className={styles.hint}>{count.label}</span>
          </div>
        ))}
      </div>
      {pkg.paymentTerms && (
        <p className={styles.line}>
          {copy.paymentTitle}: <strong>{copy.terms[pkg.paymentTerms]}</strong>
          {pkg.monthlyAmount !== null && <> · ₴{MONEY.format(pkg.monthlyAmount)}</>}
        </p>
      )}
      {canManage && <p className={styles.hint}>{copy.packageHint}</p>}
    </section>
  );
}

function MonthBlock({
  plan,
  canEdit,
  busy,
  onToggle,
}: {
  plan: ClientPlan;
  canEdit: boolean;
  busy: boolean;
  onToggle: (item: ClientMonthItem) => void;
}) {
  const { t, locale } = useLocale();
  const copy = t.clientPlan;
  const dayMonth = new Intl.DateTimeFormat(locale === "uk" ? "uk-UA" : "en-GB", { day: "numeric", month: "short" });
  const fmt = (iso: string) => dayMonth.format(new Date(`${iso}T12:00:00`));
  const range = `${fmt(plan.month.start)} – ${fmt(plan.month.end)}`;
  const next = new Date(`${plan.month.end}T12:00:00`);
  next.setDate(next.getDate() + 1);
  const done = plan.month.items.filter((item) => item.done).length;

  function hintFor(item: ClientMonthItem): string | null {
    if (item.key === "PLAN") {
      const { postsPerMonth, storiesPerMonth, reelsPerMonth } = plan.pkg;
      if (postsPerMonth === null && storiesPerMonth === null && reelsPerMonth === null) {
        return null;
      }
      return interpolate(copy.contentCounts, {
        posts: String(postsPerMonth ?? 0),
        stories: String(storiesPerMonth ?? 0),
        reels: String(reelsPerMonth ?? 0),
      });
    }
    if (item.key === "SHOOT" || item.key === "ADS" || item.key === "PUBLISHED" || item.key === "REPORT") {
      return copy.itemHints[item.key];
    }
    if (item.due) {
      const amount = item.amount === null ? "" : `₴${MONEY.format(item.amount)}`;
      const base = amount ? interpolate(copy.paymentHint, { amount, date: fmt(item.due) }) : fmt(item.due);
      return item.fromFinance ? `${base} · ${copy.fromFinance}` : base;
    }
    return null;
  }

  return (
    <section className={styles.block}>
      <div className={styles.titleRow}>
        <h3 className={styles.title}>{interpolate(copy.monthTitle, { range })}</h3>
        <span className={styles.progress}>
          {interpolate(copy.progress, { done: String(done), total: String(plan.month.items.length) })}
        </span>
      </div>
      <ul className={styles.items}>
        {plan.month.items.map((item) => {
          const label = copy.items[item.key];
          const hint = hintFor(item);
          return (
            <li key={item.key} className={styles.item}>
              <button
                type="button"
                className={item.done ? `${styles.box} ${styles.boxDone}` : styles.box}
                aria-pressed={item.done}
                aria-label={interpolate(item.done ? copy.unmarkLabel : copy.markLabel, { item: label })}
                disabled={!canEdit || busy || item.fromFinance}
                onClick={() => onToggle(item)}
              >
                {item.done ? "✓" : ""}
              </button>
              <span className={styles.stepText}>
                <span className={styles.stepName}>{label}</span>
                {hint && <span className={styles.hint}>{hint}</span>}
                {item.doneBy && <span className={styles.hint}>{interpolate(copy.doneBy, { name: item.doneBy })}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className={styles.hint}>
        {interpolate(copy.monthFooter, { date: dayMonth.format(next) })}
      </p>
    </section>
  );
}
