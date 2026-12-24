import { Panel } from "../../molecules/Panel/Panel";
import type { TeamMember } from "../../api/dashboard";
import { useLocale } from "../../i18n/useLocale";
import { initials } from "../../utils/initials";
import { LoadBar } from "../../molecules/LoadBar/LoadBar";
import styles from "./TeamWorkload.module.css";

export function TeamWorkload({ members }: { members: TeamMember[] }) {
  const { t } = useLocale();
  return (
    <Panel className={styles.panel}>
      <div className={styles.head}>
        <div className={styles.title}>{t.teamWorkload.title}</div>
      </div>
      {members.length === 0 ? (
        <div className={styles.empty}>{t.teamWorkload.empty}</div>
      ) : (
        members.map((member) => (
          <div className={styles.row} key={member.name}>
            <div className={styles.avatar}>{initials(member.name)}</div>
            <div className={styles.name}>{member.name}</div>
            <LoadBar count={member.clientCount} norm={member.clientNorm} compact />
          </div>
        ))
      )}
    </Panel>
  );
}
