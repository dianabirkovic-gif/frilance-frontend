import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMetaStatus, syncMeta } from "../../api/meta";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import styles from "./TargetPage.module.css";

/**
 * «Оновити з Meta» beside the campaigns: pulls the last 30 days now instead of waiting for the
 * morning import. Shown only where the server's Meta key serves this workspace.
 */
export function MetaSyncButton() {
  const { t } = useLocale();
  const copy = t.targetMeta;
  const queryClient = useQueryClient();
  const status = useQuery({
    queryKey: ["meta", "status"],
    queryFn: getMetaStatus,
    staleTime: 5 * 60 * 1000,
  });
  const sync = useMutation({
    mutationFn: syncMeta,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["target"] }),
  });
  if (status.data?.available !== true) return null;
  return (
    <>
      {sync.isSuccess && (
        <span className={styles.metaNote}>
          {interpolate(copy.done, { campaigns: String(sync.data.campaigns) })}
        </span>
      )}
      {sync.isError && <span className={styles.metaNote}>{copy.error}</span>}
      <button
        type="button"
        className={styles.metaSyncBtn}
        disabled={sync.isPending}
        onClick={() => sync.mutate()}
      >
        {sync.isPending ? copy.syncing : copy.sync}
      </button>
    </>
  );
}
