import { Link } from "react-router-dom";
import type { PostType, SocialPlatform } from "../../api/contentPlan";
import type { TodayItem, TodayKind, TodayWhen } from "../../api/dashboard";
import type { EventKind } from "../../api/events";
import type { TargetTaskKind } from "../../api/target";
import { useLocale } from "../../i18n/useLocale";
import { interpolate } from "../../i18n/interpolate";
import { formatMoney } from "../../utils/money";
import { safeHttpUrl } from "../../utils/safeLink/safeLink";
import styles from "./TodayPanel.module.css";

const GROUP_ORDER: TodayWhen[] = ["OVERDUE", "TODAY", "TOMORROW"];

/** Where each kind of item is worked on. */
const KIND_PATH: Record<TodayKind, string> = {
  CLIENT_REQUEST: "/clients",
  EVENT: "/",
  PUBLICATION: "/content",
  CHECK: "/content",
  APPROVAL: "/content",
  TARGET_TASK: "/target",
  PAYMENT: "/finance",
};

/**
 * «На сьогодні» — the first thing on the Overview: what is overdue, due today
 * and due tomorrow, grouped that way. The server already chose what this
 * person may see (their own clients, their own sections, payments for the
 * owner only), so this only lays it out.
 */
export function TodayPanel({ items }: { items: TodayItem[] }) {
  const { t } = useLocale();

  return (
    <section className={styles.panel} aria-labelledby="today-title">
      <div className={styles.head}>
        <h2 id="today-title" className={styles.title}>
          {t.todayPanel.title}
        </h2>
        {items.length > 0 && (
          <span className={styles.count}>
            {interpolate(t.todayPanel.countTemplate, { count: items.length })}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>{t.todayPanel.empty}</p>
      ) : (
        <div className={styles.groups}>
          {GROUP_ORDER.map((when) => {
            const group = items.filter((item) => item.when === when);
            if (group.length === 0) return null;
            return (
              <div key={when} className={styles.group}>
                <div
                  className={
                    when === "OVERDUE"
                      ? `${styles.groupLabel} ${styles.overdue}`
                      : styles.groupLabel
                  }
                >
                  {t.todayPanel.groups[when]}
                </div>
                <ul className={styles.list}>
                  {group.map((item, index) => (
                    <li key={`${item.kind}-${item.date}-${item.title}-${index}`}>
                      <Link to={itemPath(item)} className={styles.item}>
                        <span className={`${styles.kind} ${styles[item.kind.toLowerCase()]}`}>
                          {t.todayPanel.kinds[item.kind]}
                        </span>
                        <span className={styles.body}>
                          <span className={styles.itemTitle}>{item.title}</span>
                          <span className={styles.meta}>
                            {[item.clientName, detailLabel(item, t)].filter(Boolean).join(" · ")}
                          </span>
                          {item.platforms.length > 0 && (
                            <span className={styles.platforms}>
                              {item.platforms.map((platform) => (
                                <span key={platform} className={styles.platform}>
                                  {t.socialPlatform[platform as SocialPlatform] ?? platform}
                                </span>
                              ))}
                            </span>
                          )}
                        </span>
                        {item.amount !== null && (
                          <span className={styles.amount}>{formatMoney(item.amount)}</span>
                        )}
                      </Link>
                      {safeHttpUrl(item.meetingUrl) && (
                        <a
                          className={styles.join}
                          href={safeHttpUrl(item.meetingUrl) ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t.todayPanel.join}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** A client's request opens straight on that client's «Запити» tab. */
function itemPath(item: TodayItem): string {
  if (item.kind === "CLIENT_REQUEST" && item.clientId) {
    return `/clients?client=${encodeURIComponent(item.clientId)}&tab=requests`;
  }
  return KIND_PATH[item.kind];
}

function detailLabel(item: TodayItem, t: ReturnType<typeof useLocale>["t"]): string | null {
  if (!item.detail) return null;
  if (item.kind === "CLIENT_REQUEST") {
    return (
      t.todayPanel.requestDetail[item.detail as keyof typeof t.todayPanel.requestDetail] ?? null
    );
  }
  if (item.kind === "EVENT") {
    const kind = t.eventLedger.kind[item.detail as EventKind] ?? null;
    return [item.time, kind].filter(Boolean).join(" · ") || null;
  }
  if (item.kind === "TARGET_TASK") {
    return t.targetKind[item.detail as TargetTaskKind] ?? null;
  }
  return t.postType[item.detail as PostType] ?? null;
}
