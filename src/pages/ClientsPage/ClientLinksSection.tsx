import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addClientLink,
  clientLinksQueryKey,
  deleteClientLink,
  getClientLinks,
  type ClientLink,
} from "../../api/clients";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { ConfirmationDialog } from "../../organisms/ConfirmationDialog/ConfirmationDialog";
import styles from "./ClientAttachmentsTab.module.css";

/**
 * Named links on «Файли» (Diana, Dec 24): a brief, a Google Photos album, a Canva design. Only the
 * name and address are kept, so big folders stay where they live and take no room on the server.
 */
export function ClientLinksSection({ clientId, canEdit }: { clientId: string; canEdit: boolean }) {
  const { t, locale } = useLocale();
  const copy = t.clientFilesTab;
  const queryClient = useQueryClient();
  const key = clientLinksQueryKey(clientId);
  const {
    data: links,
    isLoading,
    isError,
    refetch,
  } = useQuery({ queryKey: key, queryFn: () => getClientLinks(clientId) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const add = useMutation({
    mutationFn: (link: { title: string; url: string }) => addClientLink(clientId, link),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteClientLink(clientId, id),
    onSuccess: refresh,
  });

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ClientLink | null>(null);

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!url.trim()) return;
    setError(null);
    try {
      await add.mutateAsync({ title: title.trim(), url: url.trim() });
      setTitle("");
      setUrl("");
    } catch (err) {
      setError(apiErrorMessage(err, t));
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const link = pendingDelete;
    setPendingDelete(null);
    setError(null);
    try {
      await remove.mutateAsync(link.id);
    } catch (err) {
      setError(apiErrorMessage(err, t));
    }
  }

  return (
    <section className={styles.section} aria-label={copy.linksTitle}>
      <h3 className={styles.sectionTitle}>{copy.linksTitle}</h3>
      <p className={styles.info}>{copy.linksHint}</p>

      {canEdit && (
        <form className={styles.linkForm} onSubmit={handleAdd}>
          <input
            type="text"
            className={styles.field}
            aria-label={copy.linkTitle}
            placeholder={copy.linkTitlePlaceholder}
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <input
            type="url"
            inputMode="url"
            className={styles.field}
            aria-label={copy.linkUrl}
            placeholder="https://"
            maxLength={2000}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <div className={styles.actions}>
            <button
              type="submit"
              className={styles.primary}
              disabled={add.isPending || !url.trim()}
            >
              {add.isPending ? copy.addingLink : copy.addLink}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {isLoading && <p className={styles.state}>…</p>}
      {isError && (
        <p className={styles.state} role="alert">
          {copy.loadError}{" "}
          <button type="button" className={styles.retry} onClick={() => refetch()}>
            {copy.retry}
          </button>
        </p>
      )}
      {links && links.length === 0 && <p className={styles.state}>{copy.noLinks}</p>}

      {links && links.length > 0 && (
        <ul className={styles.list}>
          {links.map((link) => (
            <li key={link.id} className={styles.item}>
              <div className={styles.itemRow}>
                <span className={styles.fileName} title={link.url}>
                  {link.title}
                </span>
              </div>
              <div className={styles.itemRow}>
                <span className={styles.meta}>
                  {interpolate(copy.uploadedByTemplate, {
                    name: link.addedByName,
                    date: new Date(link.createdAt).toLocaleDateString(locale),
                  })}
                </span>
                <span className={styles.itemActions}>
                  <a
                    className={styles.link}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {copy.open}
                  </a>
                  {link.canDelete && canEdit && (
                    <button
                      type="button"
                      className={`${styles.link} ${styles.danger}`}
                      onClick={() => setPendingDelete(link)}
                    >
                      {copy.delete}
                    </button>
                  )}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmationDialog
        open={pendingDelete !== null}
        title={copy.deleteLinkConfirmTitle}
        message={interpolate(copy.deleteConfirmMessageTemplate, {
          name: pendingDelete?.title ?? "",
        })}
        confirmLabel={copy.delete}
        isConfirming={remove.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
