import { Panel } from "../../molecules/Panel/Panel";
import { Chip, type ChipTone } from "../../atoms/Chip/Chip";
import type { ContentPlanDay, PostStatus } from "../../api/dashboard";
import { useLocale } from "../../i18n/useLocale";
import styles from "./ContentPlanStrip.module.css";

const STATUS_TONE: Record<PostStatus, ChipTone> = {
  READY: "ready",
  DRAFT: "draft",
  CHECK: "review",
  REVIEW: "review",
  PUBLISHED: "ready",
};

export function ContentPlanStrip({ days }: { days: ContentPlanDay[] }) {
  const { t } = useLocale();
  return (
    <Panel className={styles.panel}>
      <div className={styles.head}>
        <div className={styles.title}>{t.contentPlanStrip.title}</div>
      </div>
      {days.length === 0 ? (
        <div className={styles.empty}>{t.contentPlanStrip.empty}</div>
      ) : (
        days.map((day, index) => (
          <div className={styles.row} key={index}>
            <span className={styles.day}>{day.dayLabel}</span>
            <span className={styles.client}>{day.clientLabel}</span>
            <Chip tone={STATUS_TONE[day.status]} />
          </div>
        ))
      )}
    </Panel>
  );
}
