import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { firstStepsQueryKey, getFirstSteps, hideFirstSteps, type FirstStepKey } from "../../api/firstSteps";
import { useLocale } from "../../i18n/useLocale";
import { Panel } from "../../molecules/Panel/Panel";
import styles from "./FirstStepsPanel.module.css";

const STEP_LINK: Record<FirstStepKey, string> = {
  CLIENT: "/clients",
  POST: "/content",
  CABINET: "/clients",
  TELEGRAM: "/settings",
  TEAM: "/team",
  PAYMENT_DETAILS: "/settings",
};

/**
 * «Перші кроки» on the home screen of a new account: what to set up first, ticked from what is
 * already there. The owner closes it once they don't need it; it never comes back.
 */
export function FirstStepsPanel() {
  const { t } = useLocale();
  const copy = t.firstSteps;
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: firstStepsQueryKey, queryFn: getFirstSteps });
  const hide = useMutation({
    mutationFn: hideFirstSteps,
    onSuccess: (result) => queryClient.setQueryData(firstStepsQueryKey, result),
  });

  if (!data?.show) {
    return null;
  }
  const done = data.steps.filter((step) => step.done).length;

  return (
    <Panel className={styles.panel}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.title}>{copy.title}</h2>
          <p className={styles.progress}>
            {copy.progressTemplate.replace("{done}", String(done)).replace("{total}", String(data.steps.length))}
          </p>
        </div>
        <button type="button" className={styles.hide} onClick={() => hide.mutate()} disabled={hide.isPending}>
          {copy.hide}
        </button>
      </div>
      <ol className={styles.list}>
        {data.steps.map((step) => (
          <li
            key={step.key}
            className={step.done ? `${styles.step} ${styles.done}` : styles.step}
            aria-label={`${copy.steps[step.key].title}: ${step.done ? copy.doneLabel : copy.todoLabel}`}
          >
            <span className={styles.mark} aria-hidden="true">
              {step.done ? "✓" : ""}
            </span>
            <span className={styles.text}>
              <span className={styles.stepTitle}>{copy.steps[step.key].title}</span>
              <span className={styles.hint}>{copy.steps[step.key].hint}</span>
            </span>
            {!step.done && (
              <Link to={STEP_LINK[step.key]} className={styles.go}>
                {copy.go}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </Panel>
  );
}
