import { LogoutIcon } from "../../atoms/icons/icons";
import { LocaleToggleButton } from "../../atoms/LocaleToggleButton/LocaleToggleButton";
import { ThemeToggleButton } from "../../atoms/ThemeToggleButton/ThemeToggleButton";
import { useLogout } from "../../hooks/useLogout";
import { useLocale } from "../../i18n/useLocale";
import styles from "./Topbar.module.css";

interface TopbarProps {
  title: string;
  subtitle: string;
}

/**
 * The page title and the few controls that work everywhere: language, theme
 * and «Вийти». Search, notifications and settings were drawn here before any
 * of them did anything; they come back when they work.
 */
export function Topbar({ title, subtitle }: TopbarProps) {
  const { t } = useLocale();
  const logout = useLogout();
  return (
    <header className={styles.topbar}>
      <div>
        <div className={styles.pageTitle}>{title}</div>
        <div className={styles.pageSub}>{subtitle}</div>
      </div>
      <div className={styles.actions}>
        <LocaleToggleButton />
        <ThemeToggleButton />
        <button
          type="button"
          className={styles.iconBtn}
          aria-label={t.topbar.logoutLabel}
          title={t.topbar.logoutLabel}
          onClick={logout}
        >
          <LogoutIcon width={16} height={16} />
        </button>
      </div>
    </header>
  );
}
