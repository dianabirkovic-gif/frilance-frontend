import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clientAgreementQueryKey,
  clientRequestsQueryKey,
  getClientAgreement,
  getClientRequests,
  saveClientAgreement,
  updateClientRequestStatus,
  type ClientAgreement,
  type ClientRequest,
  type ClientRequestStatus,
} from "../../api/clientWork";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { formatLongDate, formatSentAt } from "../../utils/calendarDays";
import styles from "./ClientRequestsTab.module.css";

const NEXT_STATUS: Record<ClientRequestStatus, ClientRequestStatus> = {
  NEW: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: "IN_PROGRESS",
  DECLINED: "IN_PROGRESS",
};

/**
 * The client card's «Запити» tab: what the client asked for from their
 * cabinet, worked through new → in progress → done, and «Домовленості», the
 * terms the agency writes down and the client reads in the cabinet.
 */
export function ClientRequestsTab({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  return (
    <div className={styles.tab}>
      <RequestsBlock clientId={clientId} canEdit={canEdit} />
      <AgreementBlock clientId={clientId} canEdit={canEdit} />
    </div>
  );
}

function RequestsBlock({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  const { t, locale } = useLocale();
  const copy = t.clientWork;
  const queryClient = useQueryClient();
  const [error, setError] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: clientRequestsQueryKey(clientId),
    queryFn: () => getClientRequests(clientId),
  });

  const move = useMutation({
    mutationFn: ({
      id,
      status,
      reply,
    }: {
      id: string;
      status: ClientRequestStatus;
      reply?: string;
    }) => updateClientRequestStatus(id, status, reply),
    onSuccess: (updated) => {
      setError(false);
      queryClient.setQueryData<ClientRequest[]>(clientRequestsQueryKey(clientId), (old) =>
        old?.map((request) => (request.id === updated.id ? updated : request)),
      );
      // «На сьогодні» lists open requests.
      return queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: () => setError(true),
  });

  const actionLabel: Record<ClientRequestStatus, string> = {
    NEW: copy.take,
    IN_PROGRESS: copy.done,
    DONE: copy.reopen,
    DECLINED: copy.reopen,
  };
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  return (
    <section className={styles.block}>
      <h3 className={styles.title}>{copy.requestsTitle}</h3>
      <p className={styles.info}>{copy.requestsIntro}</p>

      {isLoading && <p className={styles.state}>{copy.loading}</p>}
      {isError && (
        <p className={styles.state}>
          {copy.loadError}{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            {copy.retry}
          </button>
        </p>
      )}
      {data && data.length === 0 && <p className={styles.state}>{copy.empty}</p>}

      {data && data.length > 0 && (
        <ul className={styles.list}>
          {data.map((request) => (
            <li
              key={request.id}
              className={
                request.status === "DONE" || request.status === "DECLINED"
                  ? `${styles.item} ${styles.done}`
                  : styles.item
              }
            >
              <div className={styles.itemHead}>
                {request.urgent && request.status !== "DONE" && request.status !== "DECLINED" && (
                  <span className={styles.urgent}>{copy.urgent}</span>
                )}
                <span className={`${styles.status} ${styles[request.status.toLowerCase()]}`}>
                  {copy.status[request.status]}
                </span>
                <span className={styles.date}>
                  {interpolate(copy.sentTemplate, {
                    date: formatSentAt(request.createdAt, locale),
                  })}
                </span>
              </div>
              <p className={styles.itemTitle}>{request.title}</p>
              {request.details && <p className={styles.details}>{request.details}</p>}
              {request.requestedBy && <p className={styles.details}>{request.requestedBy}</p>}
              {request.reply && replyingTo !== request.id && (
                <div className={styles.reply}>
                  <span className={styles.replyLabel}>
                    {request.repliedAt
                      ? interpolate(copy.repliedTemplate, {
                          date: formatSentAt(request.repliedAt, locale),
                        })
                      : copy.replyLabel}
                  </span>
                  <p>{request.reply}</p>
                </div>
              )}
              {canEdit && replyingTo === request.id && (
                <ReplyForm
                  request={request}
                  busy={move.isPending}
                  onSend={(reply, status) =>
                    move.mutate(
                      { id: request.id, status, reply },
                      { onSuccess: () => setReplyingTo(null) },
                    )
                  }
                  onCancel={() => setReplyingTo(null)}
                />
              )}
              {canEdit && replyingTo !== request.id && (
                <div className={styles.row}>
                  <button
                    type="button"
                    className={request.status === "DONE" ? styles.secondary : styles.primary}
                    disabled={move.isPending}
                    onClick={() =>
                      move.mutate({ id: request.id, status: NEXT_STATUS[request.status] })
                    }
                  >
                    {actionLabel[request.status]}
                  </button>
                  {request.status === "NEW" && (
                    <button
                      type="button"
                      className={styles.secondary}
                      disabled={move.isPending}
                      onClick={() => move.mutate({ id: request.id, status: "DONE" })}
                    >
                      {copy.done}
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => setReplyingTo(request.id)}
                  >
                    {request.reply ? copy.replyEdit : copy.replyOpen}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className={styles.error}>{copy.actionError}</p>}
    </section>
  );
}

/**
 * Diana, Dec 27: answer a request in words. «Надіслати відповідь» keeps the status and sends the
 * text to the client; «Не можемо виконати» closes the request with it, and needs one.
 */
function ReplyForm({
  request,
  busy,
  onSend,
  onCancel,
}: {
  request: ClientRequest;
  busy: boolean;
  onSend: (reply: string, status: ClientRequestStatus) => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const copy = t.clientWork;
  const [text, setText] = useState(request.reply ?? "");
  const [needsReason, setNeedsReason] = useState(false);
  const blank = text.trim() === "";
  const keepStatus: ClientRequestStatus = request.status === "NEW" ? "IN_PROGRESS" : request.status;

  return (
    <div className={styles.form}>
      <textarea
        className={styles.textarea}
        value={text}
        maxLength={2000}
        rows={3}
        aria-label={copy.replyLabel}
        placeholder={copy.replyPlaceholder}
        onChange={(event) => {
          setText(event.target.value);
          setNeedsReason(false);
        }}
      />
      {needsReason && <p className={styles.error}>{copy.replyNeeded}</p>}
      <div className={styles.row}>
        <button
          type="button"
          className={styles.primary}
          disabled={busy || blank}
          onClick={() => onSend(text, keepStatus)}
        >
          {copy.replySend}
        </button>
        <button
          type="button"
          className={styles.secondary}
          disabled={busy}
          onClick={() => (blank ? setNeedsReason(true) : onSend(text, "DECLINED"))}
        >
          {copy.replyDecline}
        </button>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {copy.replyCancel}
        </button>
      </div>
    </div>
  );
}

function AgreementBlock({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  const { t, locale } = useLocale();
  const copy = t.clientWork;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: clientAgreementQueryKey(clientId),
    queryFn: () => getClientAgreement(clientId),
  });

  return (
    <section className={styles.block}>
      <h3 className={styles.title}>{copy.agreementsTitle}</h3>
      <p className={styles.info}>{copy.agreementsIntro}</p>
      {isLoading && <p className={styles.state}>{copy.loading}</p>}
      {isError && (
        <p className={styles.state}>
          {copy.loadError}{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            {copy.retry}
          </button>
        </p>
      )}
      {data &&
        (canEdit ? (
          // Mounted once the saved text is here, so the editor starts from it.
          <AgreementEditor clientId={clientId} agreement={data} />
        ) : data.text ? (
          <p className={styles.agreementText}>{data.text}</p>
        ) : (
          <p className={styles.state}>{copy.readOnlyEmpty}</p>
        ))}
      {data?.updatedAt && (
        <p className={styles.info}>
          {interpolate(copy.updatedTemplate, { date: formatLongDate(data.updatedAt, locale) })}
        </p>
      )}
    </section>
  );
}

function AgreementEditor({
  clientId,
  agreement,
}: {
  clientId: string;
  agreement: ClientAgreement;
}) {
  const { t } = useLocale();
  const copy = t.clientWork;
  const queryClient = useQueryClient();
  const [text, setText] = useState(agreement.text ?? "");
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: () => saveClientAgreement(clientId, text),
    onSuccess: (next) => {
      setSaved(true);
      queryClient.setQueryData(clientAgreementQueryKey(clientId), next);
    },
  });
  const changed = text !== (agreement.text ?? "");

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <textarea
        className={styles.textarea}
        value={text}
        maxLength={4000}
        rows={7}
        aria-label={copy.agreementsTitle}
        placeholder={copy.agreementsPlaceholder}
        onChange={(event) => {
          setText(event.target.value);
          setSaved(false);
        }}
      />
      <div className={styles.row}>
        <button type="submit" className={styles.primary} disabled={save.isPending || !changed}>
          {save.isPending ? copy.saving : copy.save}
        </button>
        {saved && !changed && <span className={styles.saved}>{copy.saved}</span>}
      </div>
      {save.isError && <p className={styles.error}>{copy.saveError}</p>}
    </form>
  );
}
