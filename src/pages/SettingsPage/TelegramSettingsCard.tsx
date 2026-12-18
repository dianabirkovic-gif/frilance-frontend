import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { disconnectTelegram, getTelegramStatus, startTelegramLink, telegramStatusQueryKey } from "../../api/telegram";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { useLocale } from "../../i18n/useLocale";
import styles from "./SettingsPage.module.css";

/**
 * «Сповіщення в Telegram»: every signed-in person connects their own chat.
 * The button asks the server for a one-time t.me link; opening it and pressing
 * Start in the bot connects the chat, and while the link is shown the status
 * is re-read every few seconds so the card turns «Підключено» by itself.
 */
export function TelegramSettingsCard() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [link, setLink] = useState<string | null>(null);
  const { data } = useQuery({
    queryKey: telegramStatusQueryKey,
    queryFn: getTelegramStatus,
    refetchInterval: (query) => (link && !query.state.data?.connected ? 4000 : false),
  });

  const connect = useMutation({
    mutationFn: startTelegramLink,
    onSuccess: (result) => setLink(result.url),
  });
  const disconnect = useMutation({
    mutationFn: disconnectTelegram,
    onSuccess: (status) => {
      queryClient.setQueryData(telegramStatusQueryKey, status);
      setLink(null);
    },
  });

  if (!data) {
    return null;
  }

  const connected = data.connected;
  const error = connect.error ?? disconnect.error;

  return (
    <section className={styles.card} aria-labelledby="settings-telegram">
      <h2 id="settings-telegram" className={styles.cardTitle}>
        {t.settingsPage.telegramTitle}
      </h2>
      <p className={styles.hint}>{t.settingsPage.telegramHint}</p>

      {!data.available && !connected ? (
        <p className={styles.note}>{t.settingsPage.telegramUnavailable}</p>
      ) : (
        <div className={styles.formFooter}>
          <span className={connected ? styles.savedNote : styles.rowHint}>
            {connected ? t.settingsPage.telegramConnected : t.settingsPage.telegramNotConnected}
          </span>
          {connected ? (
            <button
              type="button"
              className={styles.retry}
              disabled={disconnect.isPending}
              onClick={() => disconnect.mutate()}
            >
              {t.settingsPage.telegramDisconnect}
            </button>
          ) : link ? (
            <a className={styles.save} href={link} target="_blank" rel="noreferrer">
              {t.settingsPage.telegramOpenBot}
            </a>
          ) : (
            <button
              type="button"
              className={styles.save}
              disabled={connect.isPending}
              onClick={() => connect.mutate()}
            >
              {connect.isPending ? t.settingsPage.telegramConnecting : t.settingsPage.telegramConnect}
            </button>
          )}
        </div>
      )}
      {link && !connected && <p className={styles.note}>{t.settingsPage.telegramLinkNote}</p>}
      {error && (
        <p className={styles.error} role="alert">
          {apiErrorMessage(error, t)}
        </p>
      )}
    </section>
  );
}
