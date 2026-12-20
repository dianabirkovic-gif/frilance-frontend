import { useState } from "react";
import type { FinanceEntry, FinanceEntryType } from "../../api/finance";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { formatMoney } from "../../utils/money";
import { groupProjects, lineWho, type FinanceProject } from "./projects";
import styles from "./FinanceProjects.module.css";

/** What a quick-add button starts a new operation with. */
export interface EntryPreset {
  type: FinanceEntryType;
  title: string;
  clientId: string | null;
}

interface FinanceProjectsProps {
  entries: FinanceEntry[];
  /** `YYYY-MM` on screen. */
  month: string;
  locale: string;
  canEdit: boolean;
  /** A freelancer has no team to pay, so no «SMM» or «ПМ» quick-adds. */
  canPayTeam: boolean;
  /** The line whose status is being changed right now. */
  busyId: string | null;
  /** The project being copied into the next month right now. */
  repeatingKey: string | null;
  /** What came of the last copy into the next month, by project. */
  repeatNotes: Record<string, string>;
  onAdd: (preset: EntryPreset) => void;
  onEdit: (entry: FinanceEntry) => void;
  onToggle: (entry: FinanceEntry) => void;
  onRepeat: (clientId: string | null) => void;
}

function nextMonthName(month: string, locale: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, monthNumber, 1));
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "uk-UA", {
    month: "long",
    timeZone: "UTC",
  }).format(next);
}

/**
 * «Проєкти»: the month by client. Each card opens to what the client pays and
 * what the agency pays out for it, every line with one button that switches
 * it between «Очікує» and «Оплачено».
 */
export function FinanceProjects(props: FinanceProjectsProps) {
  const { t } = useLocale();
  const copy = t.financeProjects;
  const projects = groupProjects(props.entries);
  const [openKey, setOpenKey] = useState<string | null>(
    projects.length === 1 ? (projects[0].clientId ?? "") : null,
  );

  return (
    <section className={styles.section} aria-labelledby="finance-projects-title">
      <div className={styles.head}>
        <h2 id="finance-projects-title" className={styles.title}>
          {copy.title}
        </h2>
        {props.canEdit && (
          <button
            type="button"
            className={styles.addProject}
            onClick={() => props.onAdd({ type: "INCOME", title: "", clientId: null })}
          >
            {copy.newProject}
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <p className={styles.empty}>{copy.empty}</p>
      ) : (
        projects.map((project) => {
          const key = project.clientId ?? "";
          return (
            <ProjectCard
              key={key || "none"}
              project={project}
              open={openKey === key}
              onOpen={() => setOpenKey(openKey === key ? null : key)}
              nextMonth={nextMonthName(props.month, props.locale)}
              note={props.repeatNotes[key]}
              repeating={props.repeatingKey === key}
              {...props}
            />
          );
        })
      )}
    </section>
  );
}

function ProjectCard({
  project,
  open,
  onOpen,
  nextMonth,
  note,
  repeating,
  canEdit,
  canPayTeam,
  busyId,
  onAdd,
  onEdit,
  onToggle,
  onRepeat,
}: FinanceProjectsProps & {
  project: FinanceProject;
  open: boolean;
  onOpen: () => void;
  nextMonth: string;
  note: string | undefined;
  repeating: boolean;
}) {
  const { t } = useLocale();
  const copy = t.financeProjects;
  const name = project.name ?? copy.noClient;
  const bodyId = `project-${project.clientId ?? "none"}`;
  const quickAdds: { label: string; type: FinanceEntryType; title: string; team?: boolean }[] = [
    { label: copy.add.income, type: "INCOME", title: "" },
    { label: copy.add.smm, type: "PAYOUT", title: "SMM", team: true },
    { label: copy.add.photographer, type: "EXPENSE", title: "Фотограф" },
    { label: copy.add.pm, type: "PAYOUT", title: "Проджект-менеджер", team: true },
    { label: copy.add.tax, type: "TAX", title: "Податки" },
    { label: copy.add.travel, type: "EXPENSE", title: "Дорога" },
    { label: copy.add.apps, type: "EXPENSE", title: "Додатки" },
    { label: copy.add.other, type: "EXPENSE", title: "" },
  ];
  const summary =
    project.clientId === null
      ? interpolate(copy.costsPaidTemplate, {
          paid: project.costsPaid,
          total: project.costs.length,
        })
      : `${project.incomePaid ? copy.clientPaid : copy.clientNotPaid} · ${interpolate(
          copy.costsPaidTemplate,
          {
            paid: project.costsPaid,
            total: project.costs.length,
          },
        )}`;

  return (
    <article className={styles.card}>
      <button
        type="button"
        className={styles.cardHead}
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={onOpen}
      >
        <span className={styles.nameRow}>
          <span className={styles.name}>{name}</span>
          <span
            className={
              project.hasPending
                ? `${styles.badge} ${styles.badgeWait}`
                : `${styles.badge} ${styles.badgeDone}`
            }
          >
            {project.hasPending ? copy.hasPending : copy.allPaid}
          </span>
        </span>
        <span className={styles.figures}>
          <Figure label={copy.income} value={formatMoney(project.incomeTotal)} />
          <Figure label={copy.costs} value={formatMoney(project.costsTotal)} />
          <Figure label={copy.profit} value={formatMoney(project.profit)} accent />
        </span>
        <span className={styles.summary}>{summary}</span>
      </button>

      {open && (
        <div id={bodyId} className={styles.body}>
          {project.clientId !== null && (
            <Lines
              title={copy.clientPays}
              empty={copy.noIncome}
              lines={project.income}
              canEdit={canEdit}
              busyId={busyId}
              onEdit={onEdit}
              onToggle={onToggle}
            />
          )}
          <Lines
            title={copy.wePay}
            empty={copy.noCosts}
            lines={project.costs}
            canEdit={canEdit}
            busyId={busyId}
            onEdit={onEdit}
            onToggle={onToggle}
          />

          {canEdit && (
            <div className={styles.quickAdds}>
              {quickAdds
                .filter(
                  (item) =>
                    (project.clientId !== null || item.type !== "INCOME") &&
                    (canPayTeam || !item.team),
                )
                .map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className={styles.quickAdd}
                    onClick={() =>
                      onAdd({ type: item.type, title: item.title, clientId: project.clientId })
                    }
                  >
                    {item.label}
                  </button>
                ))}
            </div>
          )}

          <div className={styles.totals}>
            <Figure label={copy.income} value={formatMoney(project.incomeTotal)} />
            <Figure label={copy.costs} value={formatMoney(project.costsTotal)} />
            <Figure label={copy.toPay} value={formatMoney(project.toPay)} />
            <Figure label={copy.profit} value={formatMoney(project.profit)} accent />
          </div>

          {canEdit && (
            <button
              type="button"
              className={styles.repeat}
              disabled={repeating}
              onClick={() => onRepeat(project.clientId)}
            >
              {repeating ? copy.repeating : interpolate(copy.repeatTemplate, { month: nextMonth })}
            </button>
          )}
          {note && <p className={styles.note}>{note}</p>}
        </div>
      )}
    </article>
  );
}

function Figure({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <span className={styles.figure}>
      <span className={styles.figureLabel}>{label}</span>
      <span className={accent ? `${styles.figureValue} ${styles.accent}` : styles.figureValue}>
        {value}
      </span>
    </span>
  );
}

function Lines({
  title,
  empty,
  lines,
  canEdit,
  busyId,
  onEdit,
  onToggle,
}: {
  title: string;
  empty: string;
  lines: FinanceEntry[];
  canEdit: boolean;
  busyId: string | null;
  onEdit: (entry: FinanceEntry) => void;
  onToggle: (entry: FinanceEntry) => void;
}) {
  const { t } = useLocale();
  const copy = t.financeProjects;
  return (
    <div className={styles.lines}>
      <h3 className={styles.linesTitle}>{title}</h3>
      {lines.length === 0 && <p className={styles.empty}>{empty}</p>}
      {lines.map((entry) => {
        const { who, what } = lineWho(entry);
        const paid = entry.paymentStatus === "PAID";
        return (
          <div key={entry.id} className={styles.line}>
            <button
              type="button"
              className={styles.lineMain}
              onClick={() => onEdit(entry)}
              title={copy.edit}
            >
              <span className={styles.who}>{who}</span>
              {what && <span className={styles.what}>{what}</span>}
              <span className={styles.amount}>{formatMoney(entry.amount)}</span>
            </button>
            {canEdit ? (
              <button
                type="button"
                className={
                  paid
                    ? `${styles.status} ${styles.statusPaid}`
                    : `${styles.status} ${styles.statusWait}`
                }
                aria-pressed={paid}
                aria-label={`${who}: ${paid ? copy.paid : copy.pending}`}
                disabled={busyId === entry.id}
                onClick={() => onToggle(entry)}
              >
                {paid ? copy.paid : copy.pending}
              </button>
            ) : (
              <span
                className={
                  paid
                    ? `${styles.status} ${styles.statusPaid}`
                    : `${styles.status} ${styles.statusWait}`
                }
              >
                {paid ? copy.paid : copy.pending}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
