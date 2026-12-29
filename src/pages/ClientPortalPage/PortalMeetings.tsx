import type { PortalMeeting } from "../../api/portal";
import { useLocale } from "../../i18n/useLocale";
import { safeHttpUrl } from "../../utils/safeLink/safeLink";
import styles from "./ClientPortalPage.module.css";

const KYIV = "Europe/Kyiv";

/**
 * «Найближчі зустрічі» (Diana, Dec 29): the Zoom calls and meetings the team chose
 * to show this client, soonest first, each with «Приєднатися» when it has a link.
 * Times are the agency's (Kyiv), as the reminder in Telegram says them.
 */
export function PortalMeetings({ meetings }: { meetings: PortalMeeting[] }) {
  const { t, locale } = useLocale();
  if (meetings.length === 0) return null;
  const tag = locale === "en" ? "en-GB" : "uk-UA";
  const day = new Intl.DateTimeFormat(tag, {
    weekday: "short",
    day: "numeric",
    month: "long",
    timeZone: KYIV,
  });
  const time = new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", timeZone: KYIV });

  return (
    <section className={styles.meetings} aria-labelledby="portal-meetings-title">
      <h2 id="portal-meetings-title" className={styles.helpTitle}>
        {t.clientPortal.meetings.title}
      </h2>
      <ul className={styles.meetingList}>
        {meetings.map((meeting) => {
          const at = new Date(meeting.startsAt);
          const url = safeHttpUrl(meeting.meetingUrl);
          return (
            <li key={meeting.id} className={styles.meeting}>
              <div>
                <div className={styles.meetingWhen}>
                  {day.format(at)}, {time.format(at)}
                </div>
                <div className={styles.meetingTitle}>
                  {t.eventLedger.kind[meeting.kind]} · {meeting.title}
                </div>
              </div>
              {url && (
                <a className={styles.primary} href={url} target="_blank" rel="noopener noreferrer">
                  {t.clientPortal.meetings.join}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
