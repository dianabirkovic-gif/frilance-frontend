import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AppSection } from "../../api/auth";
import {
  getSectionSettings,
  sectionSettingsQueryKey,
  updateSectionSettings,
} from "../../api/settings";
import { useAuth } from "../../hooks/useAuth";
import { useLocale } from "../../i18n/useLocale";
import { useTheme } from "../../theme/useTheme";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { ContentCheckSettingsCard } from "./ContentCheckSettingsCard";
import { DeleteAccountCard } from "./DeleteAccountCard";
import { PaymentSettingsCard } from "./PaymentSettingsCard";
import { TelegramSettingsCard } from "./TelegramSettingsCard";
import styles from "./SettingsPage.module.css";

type SwitchableSection = "CONTENT" | "TARGET" | "FINANCE";

/**
 * «Налаштування». Everyone connects their own Telegram here. The account
 * owner (agency owner or freelancer) also switches off the sections they don't
 * use — an SMM-only freelancer turns off Таргет, a targetologist turns off the
 * content plan — and sets the payment details. Switched-off sections disappear
 * for everyone in the account; nothing is deleted. Per-person access inside an
 * agency stays in «Команда».
 */
export function SettingsPage() {
  const { t } = useLocale();
  const { ownsTenant } = useAuth();

  usePageHeader({ title: t.settingsPage.title, subtitle: t.settingsPage.subtitle });

  return (
    <div className={styles.page}>
      {ownsTenant && <OwnerSettings />}
      {ownsTenant && <ContentCheckSettingsCard />}
      <TelegramSettingsCard />
      <AppearanceCard />
      <DeleteAccountCard />
    </div>
  );
}

/**
 * Light or dark (Diana, Dec 28): here rather than as a sun in the top bar, which made the site look
 * generated. The choice is kept in this browser, as before.
 */
export function AppearanceCard() {
  const { t } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const copy = t.settingsPage.appearance;
  return (
    <section className={styles.card} aria-labelledby="settings-appearance">
      <h2 id="settings-appearance" className={styles.cardTitle}>
        {copy.title}
      </h2>
      <p className={styles.hint}>{copy.hint}</p>
      <div className={styles.segmented} role="radiogroup" aria-label={copy.title}>
        {(["light", "dark"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={theme === option}
            className={theme === option ? `${styles.segment} ${styles.segmentOn}` : styles.segment}
            onClick={() => {
              if (theme !== option) toggleTheme();
            }}
          >
            {copy[option]}
          </button>
        ))}
      </div>
    </section>
  );
}

/** The workspace-wide part: sections on/off, payment details, the team note. */
function OwnerSettings() {
  const { t } = useLocale();
  const { refreshSession, canManageTeam } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: sectionSettingsQueryKey,
    queryFn: getSectionSettings,
  });

  const save = useMutation({
    mutationFn: updateSectionSettings,
    onSuccess: async (settings) => {
      queryClient.setQueryData(sectionSettingsQueryKey, settings);
      await refreshSession();
      // Every screen's data depends on which sections are on.
      await queryClient.invalidateQueries();
    },
  });

  if (isLoading) {
    return <div className={styles.state}>{t.settingsPage.loading}</div>;
  }

  if (isError || !data) {
    return (
      <div className={styles.state}>
        <p>{t.settingsPage.loadError}</p>
        <button type="button" className={styles.retry} onClick={() => refetch()}>
          {t.settingsPage.retry}
        </button>
      </div>
    );
  }

  const disabled = new Set<AppSection>(data.disabled);

  function toggle(section: AppSection) {
    const next = new Set(disabled);
    if (next.has(section)) {
      next.delete(section);
    } else {
      next.add(section);
    }
    save.mutate([...next]);
  }

  function wouldLeaveNoWork(section: AppSection) {
    if (disabled.has(section)) return false;
    const other: AppSection | null =
      section === "CONTENT" ? "TARGET" : section === "TARGET" ? "CONTENT" : null;
    return other !== null && disabled.has(other);
  }

  return (
    <>
      <section className={styles.card} aria-labelledby="settings-sections">
        <h2 id="settings-sections" className={styles.cardTitle}>
          {t.settingsPage.sectionsTitle}
        </h2>
        <p className={styles.hint}>{t.settingsPage.sectionsHint}</p>

        <ul className={styles.list}>
          {data.switchable.map((section) => {
            const isOn = !disabled.has(section);
            const locked = wouldLeaveNoWork(section);
            return (
              <li key={section} className={styles.row}>
                <div className={styles.rowText}>
                  <span className={styles.rowTitle}>{t.appSection[section]}</span>
                  <span className={styles.rowHint}>
                    {t.settingsPage.sectionHints[section as SwitchableSection] ?? ""}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={t.appSection[section]}
                  className={isOn ? `${styles.switch} ${styles.switchOn}` : styles.switch}
                  disabled={save.isPending || locked}
                  onClick={() => toggle(section)}
                >
                  <span className={styles.knob} />
                  <span className={styles.switchLabel}>
                    {isOn ? t.settingsPage.on : t.settingsPage.off}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className={styles.note}>{t.settingsPage.keepOneNote}</p>
        {save.isError && (
          <p className={styles.error} role="alert">
            {t.settingsPage.saveError}
          </p>
        )}
      </section>

      {!disabled.has("FINANCE") && <PaymentSettingsCard />}

      {canManageTeam && <p className={styles.note}>{t.settingsPage.teamNote}</p>}
    </>
  );
}
