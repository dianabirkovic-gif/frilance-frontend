import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createPortalLink,
  getPortalLink,
  portalLinkQueryKey,
  portalUrl,
  revokePortalLink,
  type PortalLink,
} from "../../api/portal";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { formatLongDate } from "../../utils/calendarDays";
import styles from "./ClientPortalTab.module.css";

/**
 * The client drawer's «Кабінет» tab: the client's private link to their
 * cabinet. The link is the client's whole access (no account), so replacing it
 * is how a leaked link is shut, and turning it off closes the cabinet.
 */
export function ClientPortalTab({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  const { t, locale } = useLocale();
  const copy = t.clientPortalLink;
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: link, isLoading, isError, refetch } = useQuery({
    queryKey: portalLinkQueryKey(clientId),
    queryFn: () => getPortalLink(clientId),
  });

  const onDone = (next: PortalLink) => {
    setCopied(false);
    setError(null);
    queryClient.setQueryData(portalLinkQueryKey(clientId), next);
  };
  const create = useMutation({
    mutationFn: () => createPortalLink(clientId),
    onSuccess: onDone,
    onError: () => setError(copy.actionError),
  });
  const revoke = useMutation({
    mutationFn: () => revokePortalLink(clientId),
    onSuccess: () => onDone({ active: false, token: null, createdAt: null }),
    onError: () => setError(copy.actionError),
  });

  const url = link?.active && link.token ? portalUrl(link.token) : null;

  async function handleCopy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function handleReplace() {
    if (window.confirm(copy.replaceConfirm)) create.mutate();
  }

  function handleRevoke() {
    if (window.confirm(copy.revokeConfirm)) revoke.mutate();
  }

  const busy = create.isPending || revoke.isPending;

  return (
    <div className={styles.tab}>
      <h3 className={styles.title}>{copy.title}</h3>
      <p className={styles.info}>{copy.intro}</p>

      {isLoading && <p className={styles.state}>{copy.loading}</p>}
      {isError && (
        <p className={styles.state}>
          {copy.loadError}{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            {t.clientPortal.retry}
          </button>
        </p>
      )}

      {link && url && (
        <div className={styles.linkBox}>
          <input
            className={styles.url}
            readOnly
            value={url}
            aria-label={copy.title}
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className={styles.row}>
            <button type="button" className={styles.primary} onClick={handleCopy}>
              {copied ? copy.copied : copy.copy}
            </button>
            <a className={styles.secondary} href={url} target="_blank" rel="noopener noreferrer">
              {copy.open}
            </a>
          </div>
          {link.createdAt && (
            <p className={styles.info}>{interpolate(copy.createdTemplate, { date: formatLongDate(link.createdAt, locale) })}</p>
          )}
          {canEdit && (
            <div className={styles.row}>
              <button type="button" className={styles.secondary} disabled={busy} onClick={handleReplace}>
                {copy.replace}
              </button>
              <button type="button" className={styles.danger} disabled={busy} onClick={handleRevoke}>
                {copy.revoke}
              </button>
            </div>
          )}
        </div>
      )}

      {link && !url && (canEdit ? (
        <div className={styles.row}>
          <button type="button" className={styles.primary} disabled={busy} onClick={() => create.mutate()}>
            {create.isPending ? copy.creating : copy.create}
          </button>
        </div>
      ) : (
        <p className={styles.info}>{copy.noRights}</p>
      ))}

      {error && <p className={styles.error}>{error}</p>}

      <ul className={styles.sees}>
        {copy.whatClientSees.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
