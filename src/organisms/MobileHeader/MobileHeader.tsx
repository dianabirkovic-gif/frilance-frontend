import { initials } from "../../utils/initials";
import { LogoutIcon } from "../../atoms/icons/icons";
import { LocaleToggleButton } from "../../atoms/LocaleToggleButton/LocaleToggleButton";
import { ThemeToggleButton } from "../../atoms/ThemeToggleButton/ThemeToggleButton";
import { useAuth } from "../../hooks/useAuth";
import { useLogout } from "../../hooks/useLogout";
import { useLocale } from "../../i18n/useLocale";
import styles from "./MobileHeader.module.css";

interface MobileHeaderProps {
  title: string;
  greeting: string;
  userName: string;
}

export function MobileHeader({ title, greeting, userName }: MobileHeaderProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const logout = useLogout();
  return (
    <header className={styles.header}>
      <div className={styles.safeTop} />
      <div className={styles.row}>
        <div className={styles.greet}>
          <div className={styles.avatar}>{initials(userName)}</div>
          <div>
            <div className={styles.hello}>{greeting}</div>
            <div className={styles.name}>{title}</div>
          </div>
        </div>
        <div className={styles.actions}>
          <LocaleToggleButton size="mobile" />
          <ThemeToggleButton size="mobile" />
          <button
            type="button"
            className={styles.iconBtn}
            aria-label={t.mobileHeader.logoutLabel}
            title={t.mobileHeader.logoutLabel}
            onClick={logout}
          >
            <LogoutIcon width={16} height={16} />
          </button>
        </div>
      </div>
      <div className={styles.wsChip}>
        <div className={styles.wsLeft}>
          <span className={styles.wsDot} />
          {t.workspace.modeLabel}: {user?.role === "FREELANCER" ? t.workspace.freelancer : t.workspace.agency}
        </div>
      </div>
    </header>
  );
}
