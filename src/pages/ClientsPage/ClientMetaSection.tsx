import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getMetaAccounts,
  getMetaLink,
  getMetaStatus,
  saveMetaLink,
  type MetaLink,
} from "../../api/meta";
import { useLocale } from "../../i18n/useLocale";
import styles from "./ClientMetaSection.module.css";

/**
 * «Meta» on a client's Огляд, for the workspace owner: which ad account and which Instagram belong
 * to this client. Shown only where the server's Meta key serves this workspace; once linked, the
 * client's campaigns arrive in «Таргет» every morning.
 */
export function ClientMetaSection({ clientId }: { clientId: string }) {
  const { t } = useLocale();
  const copy = t.clientMeta;
  const queryClient = useQueryClient();
  const status = useQuery({
    queryKey: ["meta", "status"],
    queryFn: getMetaStatus,
    staleTime: 5 * 60 * 1000,
  });
  const available = status.data?.available === true;
  const accounts = useQuery({
    queryKey: ["meta", "accounts"],
    queryFn: getMetaAccounts,
    enabled: available,
  });
  const link = useQuery({
    queryKey: ["meta", "link", clientId],
    queryFn: () => getMetaLink(clientId),
    enabled: available,
  });
  const [draft, setDraft] = useState<MetaLink>({ adAccountId: null, instagramAccountId: null });
  useEffect(() => {
    if (link.data) setDraft(link.data);
  }, [link.data]);
  const save = useMutation({
    mutationFn: () => saveMetaLink(clientId, draft),
    onSuccess: (saved) => queryClient.setQueryData(["meta", "link", clientId], saved),
  });

  if (!available) return null;
  const changed =
    (link.data?.adAccountId ?? null) !== draft.adAccountId ||
    (link.data?.instagramAccountId ?? null) !== draft.instagramAccountId;

  return (
    <section className={styles.block} aria-labelledby={`meta-${clientId}`}>
      <h3 id={`meta-${clientId}`} className={styles.title}>
        {copy.title}
      </h3>
      <p className={styles.hint}>{copy.hint}</p>
      <label className={styles.field}>
        {copy.adAccount}
        <select
          value={draft.adAccountId ?? ""}
          onChange={(event) => setDraft({ ...draft, adAccountId: event.target.value || null })}
        >
          <option value="">{copy.none}</option>
          {accounts.data?.adAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name || account.id}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        {copy.instagram}
        <select
          value={draft.instagramAccountId ?? ""}
          onChange={(event) =>
            setDraft({ ...draft, instagramAccountId: event.target.value || null })
          }
        >
          <option value="">{copy.none}</option>
          {accounts.data?.instagramAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name || account.id}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.save}
          disabled={!changed || save.isPending}
          onClick={() => save.mutate()}
        >
          {copy.save}
        </button>
        {save.isSuccess && !changed && <span className={styles.saved}>{copy.saved}</span>}
        {save.isError && <span className={styles.saved}>{copy.error}</span>}
      </div>
    </section>
  );
}
