import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getClients } from "../../api/clients";
import { createEvent, shownToClientByDefault, type EventKind } from "../../api/events";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { useLocale } from "../../i18n/useLocale";
import styles from "./AddEventDialog.module.css";

const KINDS: EventKind[] = ["ZOOM", "SHOOT", "MEETING", "OTHER"];

function todayInKyiv(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date());
}

/**
 * «+» → «Подія»: a Zoom call, a shoot, a meeting. Mounted only while open, so
 * every opening starts from a clean form.
 */
export function AddEventDialog({
  canPickClient,
  onClose,
}: {
  canPickClient: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const copy = t.addEvent;
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EventKind>("ZOOM");
  const [date, setDate] = useState(todayInKyiv);
  const [time, setTime] = useState("");
  const [clientId, setClientId] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  // Null until someone ticks or unticks it: then a Zoom or a meeting is shown, anything else not.
  const [showChoice, setShowChoice] = useState<boolean | null>(null);
  const showToClient = showChoice ?? shownToClientByDefault(kind);

  const clients = useQuery({ queryKey: ["clients"], queryFn: getClients, enabled: canPickClient });

  const save = useMutation({
    mutationFn: () =>
      createEvent({
        title: title.trim(),
        kind,
        date,
        time: time || null,
        clientId: clientId || null,
        showToClient: Boolean(clientId) && showToClient,
        meetingUrl: meetingUrl.trim() || null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
    },
  });

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <form
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-event-title"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim() && date) save.mutate();
        }}
      >
        <h2 id="add-event-title" className={styles.title}>
          {copy.title}
        </h2>

        <label className={styles.field}>
          {copy.nameLabel}
          <input
            value={title}
            maxLength={200}
            placeholder={copy.namePlaceholder}
            onChange={(event) => setTitle(event.target.value)}
            autoFocus
          />
        </label>

        <div className={styles.field}>
          {copy.kindLabel}
          <div className={styles.kinds} role="radiogroup" aria-label={copy.kindLabel}>
            {KINDS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                className={kind === value ? `${styles.kind} ${styles.kindActive}` : styles.kind}
                onClick={() => setKind(value)}
              >
                {t.eventLedger.kind[value]}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.row}>
          <label className={styles.field}>
            {copy.dateLabel}
            <input
              type="date"
              value={date}
              required
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            {copy.timeLabel}
            <input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
          </label>
        </div>

        {canPickClient && (
          <label className={styles.field}>
            {copy.clientLabel}
            <select value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="">{copy.noClient}</option>
              {(clients.data ?? []).map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className={styles.field}>
          {copy.linkLabel}
          <input
            type="url"
            inputMode="url"
            value={meetingUrl}
            maxLength={500}
            placeholder={copy.linkPlaceholder}
            onChange={(event) => setMeetingUrl(event.target.value)}
          />
        </label>

        {clientId && (
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={showToClient}
              onChange={(event) => setShowChoice(event.target.checked)}
            />
            <span>
              {copy.showToClient}
              <span className={styles.checkHint}>{copy.showToClientHint}</span>
            </span>
          </label>
        )}

        <p className={styles.hint}>{copy.hint}</p>
        {save.isError && <p className={styles.error}>{apiErrorMessage(save.error, t)}</p>}

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondary}
            onClick={onClose}
            disabled={save.isPending}
          >
            {copy.cancel}
          </button>
          <button
            type="submit"
            className={styles.primary}
            disabled={save.isPending || !title.trim() || !date}
          >
            {save.isPending ? copy.saving : copy.save}
          </button>
        </div>
      </form>
    </>
  );
}
