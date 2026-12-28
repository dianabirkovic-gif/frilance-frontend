import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  contentCheckQueryKey,
  getContentCheckSettings,
  updateContentCheckSettings,
} from "../../api/contentCheck";
import { POST_TYPE_ORDER, type PostType } from "../../api/contentPlan";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { useLocale } from "../../i18n/useLocale";
import styles from "./SettingsPage.module.css";

/**
 * «Перевірка в агенції»: whether content goes to the owner or a project manager before the
 * client sees it, and who checks which format. Agencies only; a freelancer never sees this card.
 */
export function ContentCheckSettingsCard() {
  const { t } = useLocale();
  const copy = t.settingsPage.contentCheck;
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: contentCheckQueryKey, queryFn: getContentCheckSettings });
  const [enabled, setEnabled] = useState(true);
  const [checkers, setCheckers] = useState<Partial<Record<PostType, string[]>>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setEnabled(data.enabled);
      setCheckers(data.checkers);
    }
  }, [data]);

  const save = useMutation({
    mutationFn: updateContentCheckSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(contentCheckQueryKey, settings);
      void queryClient.invalidateQueries({ queryKey: ["contentPlan"] });
      setSaved(true);
    },
  });

  if (!data || !data.available) {
    return null;
  }

  const toggle = (type: PostType, personId: string, on: boolean) => {
    setSaved(false);
    setCheckers((current) => {
      const list = current[type] ?? [];
      const next = on ? [...list, personId] : list.filter((id) => id !== personId);
      return { ...current, [type]: next };
    });
  };

  return (
    <section className={styles.card} aria-labelledby="settings-content-check">
      <h2 id="settings-content-check" className={styles.cardTitle}>
        {copy.title}
      </h2>
      <p className={styles.hint}>{copy.hint}</p>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate({ enabled, checkers });
        }}
      >
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => {
              setEnabled(event.target.checked);
              setSaved(false);
            }}
          />
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>{copy.enabledLabel}</span>
            <span className={styles.rowHint}>{copy.enabledHint}</span>
          </span>
        </label>

        {enabled &&
          POST_TYPE_ORDER.map((type) => {
            const picked = checkers[type] ?? [];
            return (
              <fieldset key={type} className={styles.noticeList}>
                <legend className={styles.rowTitle}>{t.postType[type]}</legend>
                {data.people.map((person) => (
                  <label key={person.id} className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={picked.includes(person.id)}
                      onChange={(event) => toggle(type, person.id, event.target.checked)}
                    />
                    <span className={styles.rowText}>
                      <span>{person.name}</span>
                    </span>
                  </label>
                ))}
                {picked.length === 0 && (
                  <span className={styles.rowHint}>{copy.defaultCheckers}</span>
                )}
              </fieldset>
            );
          })}

        <div className={styles.formFooter}>
          <button type="submit" className={styles.save} disabled={save.isPending}>
            {save.isPending ? t.settingsPage.saving : t.settingsPage.save}
          </button>
          {saved && <span className={styles.savedNote}>{copy.saved}</span>}
        </div>
        {save.error && (
          <p className={styles.error} role="alert">
            {apiErrorMessage(save.error, t)}
          </p>
        )}
      </form>
    </section>
  );
}
