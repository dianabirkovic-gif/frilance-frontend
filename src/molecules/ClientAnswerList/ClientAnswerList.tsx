import type { PortalAnswer } from "../../api/portal";
import { useLocale } from "../../i18n/useLocale";
import { formatSentAt } from "../../utils/calendarDays";
import styles from "./ClientAnswerList.module.css";

/**
 * Every answer from the client's cabinet on one post, oldest first: who approved and who asked
 * for changes, with their comment. Shown to the client in the cabinet and to the team on the post.
 */
export function ClientAnswerList({ answers }: { answers: PortalAnswer[] }) {
  const { t, locale } = useLocale();
  if (answers.length === 0) {
    return null;
  }
  const copy = t.clientAnswers;
  return (
    <div className={styles.wrap}>
      <span className={styles.title}>{copy.title}</span>
      <ul className={styles.list}>
        {answers.map((answer, index) => (
          <li key={`${answer.at}-${index}`} className={styles.item}>
            <span className={styles.line}>
              <strong className={answer.decision === "APPROVED" ? styles.approved : styles.changes}>
                {copy.decision[answer.decision]}
              </strong>
              {" · "}
              {answer.by ?? copy.unnamed}
              {" · "}
              <span className={styles.when}>{formatSentAt(answer.at, locale)}</span>
            </span>
            {answer.comment && <span className={styles.comment}>«{answer.comment}»</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
