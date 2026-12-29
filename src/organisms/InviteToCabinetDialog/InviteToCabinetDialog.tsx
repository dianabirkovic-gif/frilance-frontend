import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addPortalPerson,
  DEFAULT_ACCESS,
  getPortalPeople,
  portalPeopleQueryKey,
  portalUrl,
  type PortalPerson,
} from "../../api/portal";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import styles from "./InviteToCabinetDialog.module.css";

export interface InviteTarget {
  id: string;
  name: string;
  /** Right after «Додати клієнта»: ask first, so a new client is never invited without a press. */
  offer?: boolean;
}

/**
 * «Запросити в кабінет» (Diana, Dec 29: the old way, the last tab of the card,
 * was easy to forget). Opens with the client's link already made: the first
 * person on the client's side (the owner if there is one) or, when nobody has
 * a link yet, a new «Власник» with the owner's usual access. The ready message
 * can be edited, then shared (phone: Telegram, Viber…) or copied.
 */
export function InviteToCabinetDialog({
  target,
  canEdit,
  onClose,
}: {
  target: InviteTarget | null;
  canEdit: boolean;
  onClose: () => void;
}) {
  if (!target) return null;
  // Keyed: a new client starts a fresh dialog (offer step, message, copied note).
  return createPortal(
    <InviteBody key={target.id} target={target} canEdit={canEdit} onClose={onClose} />,
    document.body,
  );
}

function pickPerson(people: PortalPerson[]): PortalPerson | undefined {
  return people.find((person) => person.role === "OWNER") ?? people[0];
}

function InviteBody({
  target,
  canEdit,
  onClose,
}: {
  target: InviteTarget;
  canEdit: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const copy = t.inviteDialog;
  const roles = t.clientPortalLink.roles;
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(Boolean(target.offer));
  const [edited, setEdited] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const triedCreate = useRef(false);

  const people = useQuery({
    queryKey: portalPeopleQueryKey(target.id),
    queryFn: () => getPortalPeople(target.id),
    enabled: !asking,
  });
  const create = useMutation({
    mutationFn: () =>
      addPortalPerson(target.id, { name: null, role: "OWNER", ...DEFAULT_ACCESS.OWNER }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: portalPeopleQueryKey(target.id) }),
  });

  const list = people.data;
  useEffect(() => {
    if (list && list.length === 0 && canEdit && !triedCreate.current) {
      triedCreate.current = true;
      create.mutate();
    }
  }, [list, canEdit, create]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const person = list ? pickPerson(list) : undefined;
  const url = person ? portalUrl(person.token) : null;
  const message = edited ?? (url ? interpolate(copy.messageTemplate, { link: url }) : "");
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setNote(copy.copied);
    } catch {
      textRef.current?.select();
      setNote(copy.copyFailed);
    }
  }

  async function handleShare() {
    try {
      await navigator.share({ text: message });
    } catch {
      // Closed the share sheet, or the browser refused: the copy button is still there.
    }
  }

  let body;
  if (asking) {
    body = (
      <>
        <div id="invite-dialog-title" className={styles.title}>
          {interpolate(copy.offerTitleTemplate, { name: target.name })}
        </div>
        <p className={styles.text}>{copy.offerText}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={onClose}>
            {copy.offerLater}
          </button>
          <button type="button" className={styles.primary} onClick={() => setAsking(false)}>
            {copy.offerYes}
          </button>
        </div>
      </>
    );
  } else {
    const failed = people.isError || create.isError;
    const noRights = list && list.length === 0 && !canEdit;
    body = (
      <>
        <div id="invite-dialog-title" className={styles.title}>
          {interpolate(copy.titleTemplate, { name: target.name })}
        </div>
        {url ? (
          <>
            <p className={styles.text}>{copy.intro}</p>
            <label className={styles.label} htmlFor="invite-dialog-message">
              {copy.messageLabel}
            </label>
            <textarea
              id="invite-dialog-message"
              ref={textRef}
              className={styles.message}
              rows={9}
              value={message}
              onChange={(event) => {
                setEdited(event.target.value);
                setNote(null);
              }}
            />
            {person && list && list.length > 1 && (
              <p className={styles.hint}>
                {interpolate(copy.forPersonTemplate, {
                  who: [person.name, roles[person.role]].filter(Boolean).join(" · "),
                })}
              </p>
            )}
            {note && (
              <p className={styles.note} role="status">
                {note}
              </p>
            )}
            <div className={styles.actions}>
              {canShare && (
                <button type="button" className={styles.secondary} onClick={handleShare}>
                  {copy.share}
                </button>
              )}
              <button type="button" className={styles.primary} onClick={handleCopy}>
                {copy.copy}
              </button>
            </div>
            <p className={styles.hint}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {copy.preview}
              </a>
              {" · "}
              {copy.morePeople}
            </p>
          </>
        ) : failed ? (
          <p className={styles.text}>{copy.loadError}</p>
        ) : noRights ? (
          <p className={styles.text}>{copy.noRights}</p>
        ) : (
          <p className={styles.text}>{copy.loading}</p>
        )}
        <button type="button" className={styles.close} onClick={onClose} aria-label={copy.close}>
          ×
        </button>
      </>
    );
  }

  return (
    <>
      <div className={styles.backdrop} onClick={onClose} />
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-dialog-title"
      >
        {body}
      </div>
    </>
  );
}
