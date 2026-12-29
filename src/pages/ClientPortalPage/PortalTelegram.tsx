import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPortalTelegram, startPortalTelegram, stopPortalTelegram } from "../../api/portal";
import { useLocale } from "../../i18n/useLocale";
import styles from "./ClientPortalPage.module.css";

/**
 * «Сповіщення в Telegram» in the cabinet: this person connects the agency's bot and hears there that
 * content waits for their approval, a daily reminder while it still waits, and that a request is done.
 * Two taps: the first gets a one-time bot link, the second opens Telegram (a link opened after a
 * network call would be blocked on a phone). Hidden when the server has no bot.
 */
export function PortalTelegram({ token }: { token: string }) {
  const { t } = useLocale();
  const copy = t.clientPortal.telegram;
  const queryClient = useQueryClient();
  const key = ["portalTelegram", token];
  const [link, setLink] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: key,
    queryFn: () => getPortalTelegram(token),
    retry: false,
  });
  const start = useMutation({
    mutationFn: () => startPortalTelegram(token),
    onSuccess: (result) => setLink(result.url),
  });
  const stop = useMutation({
    mutationFn: () => stopPortalTelegram(token),
    onSuccess: (status) => {
      setLink(null);
      queryClient.setQueryData(key, status);
    },
  });

  if (!data || (!data.available && !data.connected)) return null;

  return (
    <section className={styles.telegram} aria-label={copy.title}>
      <div>
        <strong>{copy.title}</strong>
        <p className={styles.muted}>{data.connected ? copy.connected : copy.hint}</p>
      </div>
      {data.connected ? (
        <button
          type="button"
          className={styles.secondary}
          disabled={stop.isPending}
          onClick={() => stop.mutate()}
        >
          {copy.turnOff}
        </button>
      ) : link ? (
        <a className={styles.primary} href={link} target="_blank" rel="noreferrer">
          {copy.open}
        </a>
      ) : (
        <button
          type="button"
          className={styles.primary}
          disabled={start.isPending}
          onClick={() => start.mutate()}
        >
          {copy.connect}
        </button>
      )}
      {link && !data.connected && <p className={styles.telegramNote}>{copy.afterOpen}</p>}
      {(start.isError || stop.isError) && <p className={styles.saveError}>{copy.error}</p>}
    </section>
  );
}
