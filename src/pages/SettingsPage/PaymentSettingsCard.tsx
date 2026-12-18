import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { getPaymentSettings, updatePaymentSettings } from "../../api/finance";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { useLocale } from "../../i18n/useLocale";
import styles from "./SettingsPage.module.css";

const paymentSettingsQueryKey = ["settings", "payments"] as const;

const MAX_DETAILS_LENGTH = 2000;

/**
 * «Оплата»: the payment details the client sees in their cabinet and in a
 * reminder email, and whether the owner gets the morning email about invoices
 * that are due or overdue. Shown only while Фінанси is switched on.
 */
export function PaymentSettingsCard() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: paymentSettingsQueryKey,
    queryFn: getPaymentSettings,
  });
  const [details, setDetails] = useState("");
  const [reminderEmails, setReminderEmails] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!data) return;
    setDetails(data.paymentDetails ?? "");
    setReminderEmails(data.reminderEmails);
  }, [data]);

  const save = useMutation({
    mutationFn: updatePaymentSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(paymentSettingsQueryKey, settings);
      setSaved(true);
    },
  });

  if (isLoading || isError || !data) {
    return null;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    save.mutate({ paymentDetails: details.trim() || null, reminderEmails });
  }

  const tooLong = details.length > MAX_DETAILS_LENGTH;

  return (
    <section className={styles.card} aria-labelledby="settings-payments">
      <h2 id="settings-payments" className={styles.cardTitle}>
        {t.settingsPage.paymentsTitle}
      </h2>
      <p className={styles.hint}>{t.settingsPage.paymentsHint}</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.field}>
          <span className={styles.rowTitle}>{t.settingsPage.paymentDetailsLabel}</span>
          <textarea
            className={styles.textarea}
            value={details}
            rows={5}
            placeholder={t.settingsPage.paymentDetailsPlaceholder}
            onChange={(event) => {
              setDetails(event.target.value);
              setSaved(false);
            }}
          />
          <span className={tooLong ? styles.counterOver : styles.counter}>
            {details.length} / {MAX_DETAILS_LENGTH}
          </span>
        </label>

        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={reminderEmails}
            onChange={(event) => {
              setReminderEmails(event.target.checked);
              setSaved(false);
            }}
          />
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>{t.settingsPage.reminderEmailsLabel}</span>
            <span className={styles.rowHint}>{t.settingsPage.reminderEmailsHint}</span>
          </span>
        </label>

        <div className={styles.formFooter}>
          <button type="submit" className={styles.save} disabled={save.isPending || tooLong}>
            {save.isPending ? t.settingsPage.saving : t.settingsPage.save}
          </button>
          {saved && <span className={styles.savedNote}>{t.settingsPage.saved}</span>}
        </div>
        {save.isError && (
          <p className={styles.error} role="alert">
            {apiErrorMessage(save.error, t)}
          </p>
        )}
      </form>
    </section>
  );
}
