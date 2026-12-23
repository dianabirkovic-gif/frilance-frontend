import { useNewVersion } from "../../hooks/useNewVersion";
import { useLocale } from "../../i18n/useLocale";
import styles from "./UpdateBanner.module.css";

/** «Сайт оновився»: one tap reloads the page onto the new build. */
export function UpdateBanner() {
  const { t } = useLocale();
  const stale = useNewVersion();
  if (!stale) return null;
  return (
    <div className={styles.banner} role="status">
      <span>{t.updateBanner.text}</span>
      <button type="button" className={styles.button} onClick={() => window.location.reload()}>
        {t.updateBanner.reload}
      </button>
    </div>
  );
}
