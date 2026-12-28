import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  disconnectTelegram,
  getTelegramStatus,
  startTelegramLink,
  telegramStatusQueryKey,
  updateTelegramNotices,
  type TelegramNotices,
  type TelegramStatus,
} from "../../api/telegram";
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

  const notices = useMutation({
    mutationFn: updateTelegramNotices,
    onSuccess: (status) => queryClient.setQueryData(telegramStatusQueryKey, status),
  });

  if (!data) {
    return null;
  }

  const connected = data.connected;
  const error = connect.error ?? disconnect.error ?? notices.error;
  const current = noticesOf(data);
  const toggle = (key: keyof TelegramNotices, value: boolean) =>
    notices.mutate({ ...current, [key]: value });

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
              {connect.isPending
                ? t.settingsPage.telegramConnecting
                : t.settingsPage.telegramConnect}
            </button>
          )}
        </div>
      )}
      {link && !connected && <p className={styles.note}>{t.settingsPage.telegramLinkNote}</p>}
      {connected && (
        <fieldset className={styles.noticeList} disabled={notices.isPending}>
          <legend className={styles.rowTitle}>{t.settingsPage.telegramNoticesTitle}</legend>
          <NoticeRow
            title={t.settingsPage.telegramMorningPlan}
            hint={t.settingsPage.telegramMorningPlanHint}
            checked={current.morningPlan}
            onChange={(value) => toggle("morningPlan", value)}
          />
          <NoticeRow
            title={t.settingsPage.telegramEventReminders}
            hint={t.settingsPage.telegramEventRemindersHint}
            checked={current.eventReminders}
            onChange={(value) => toggle("eventReminders", value)}
          />
          {current.payments !== null && (
            <NoticeRow
              title={t.settingsPage.telegramPayments}
              hint={t.settingsPage.telegramPaymentsHint}
              checked={current.payments}
              onChange={(value) => toggle("payments", value)}
            />
          )}
          {current.allClients !== null && (
            <NoticeRow
              title={t.settingsPage.telegramAllClients}
              hint={t.settingsPage.telegramAllClientsHint}
              checked={current.allClients}
              onChange={(value) => toggle("allClients", value)}
            />
          )}
          {current.teamActivity !== null && (
            <NoticeRow
              title={t.settingsPage.telegramTeamActivity}
              hint={t.settingsPage.telegramTeamActivityHint}
              checked={current.teamActivity}
              onChange={(value) => toggle("teamActivity", value)}
            />
          )}
        </fieldset>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {apiErrorMessage(error, t)}
        </p>
      )}
    </section>
  );
}

function noticesOf(status: TelegramStatus): TelegramNotices {
  return {
    morningPlan: status.morningPlan ?? true,
    eventReminders: status.eventReminders ?? true,
    payments: status.payments ?? null,
    allClients: status.allClients ?? null,
    teamActivity: status.teamActivity ?? null,
  };
}

function NoticeRow({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={styles.checkRow}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{title}</span>
        <span className={styles.rowHint}>{hint}</span>
      </span>
    </label>
  );
}
