import { useState } from "react";
import type { Portal } from "../../api/portal";
import { useLocale } from "../../i18n/useLocale";
import styles from "./ClientPortalPage.module.css";

const SEEN_PREFIX = "vedy.portalHelp.seen.";

function seenKey(token: string): string {
  // Only the last characters: enough to tell links apart on one phone, without
  // keeping the whole key to the cabinet in plain sight in storage.
  return SEEN_PREFIX + token.slice(-8);
}

function wasSeen(token: string): boolean {
  try {
    return window.localStorage.getItem(seenKey(token)) === "1";
  } catch {
    return false;
  }
}

/**
 * «Як працює кабінет» (Diana, Dec 29: help the client understand what's where).
 * Open on a person's first visit from this browser; after «Зрозуміло» it folds
 * into a link that brings it back. Lines follow what this link may see and do.
 */
export function PortalHelp({ token, portal }: { token: string; portal: Portal }) {
  const { t } = useLocale();
  const copy = t.clientPortal.help;
  const [open, setOpen] = useState(() => !wasSeen(token));

  function close() {
    setOpen(false);
    try {
      window.localStorage.setItem(seenKey(token), "1");
    } catch {
      // Private mode: it simply opens again next time.
    }
  }

  if (!open) {
    return (
      <button type="button" className={styles.helpLink} onClick={() => setOpen(true)}>
        {copy.open}
      </button>
    );
  }

  const lines = [
    ...((portal.meetings?.length ?? 0) > 0 ? [copy.meetings] : []),
    ...(portal.contentEnabled
      ? [portal.canApprove === false ? copy.contentNoApprove : copy.content, copy.save]
      : []),
    ...(portal.targetEnabled ? [copy.ads] : []),
    ...(portal.financeEnabled ? [copy.payments] : []),
    ...(portal.canRequest === false ? [] : [copy.requests]),
    ...(portal.agreements ? [copy.agreements] : []),
    copy.telegram,
    copy.link,
  ];

  return (
    <section className={styles.help} aria-labelledby="portal-help-title">
      <h2 id="portal-help-title" className={styles.helpTitle}>
        {copy.title}
      </h2>
      <ul className={styles.helpList}>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div>
        <button type="button" className={styles.primary} onClick={close}>
          {copy.close}
        </button>
      </div>
    </section>
  );
}
