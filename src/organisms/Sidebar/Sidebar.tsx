import { NavLink } from "react-router-dom";
import type { NavGroup } from "../../config/navItems/navItems";
import type { Role } from "../../api/auth";
import { LAUNCH_FREE } from "../../config/launch";
import type { SubscriptionResponse } from "../../api/billing";
import { interpolate } from "../../i18n/interpolate";
import { initials } from "../../utils/initials";
import { BrandMark } from "../../atoms/BrandMark/BrandMark";
import { BRAND_NAME } from "../../config/brand";
import { type NavItem } from "../../config/navItems/navItems";
import { useLocale } from "../../i18n/useLocale";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  userName: string;
  userRole: Role;
  /** Already filtered to what this member may open — see `visibleNavGroups`. */
  navGroups: NavGroup[];
  /**
   * The signed-in user's subscription, for the trial pill above the footer.
   * Null while it loads or when it failed — the pill is a courtesy and never
   * holds the shell up. A paid plan shows no pill.
   */
  subscription?: Pick<SubscriptionResponse, "status" | "daysLeft"> | null;
}

function NavBadge({ item }: { item: NavItem }) {
  if (item.badge === undefined) return null;
  return (
    <span className={item.danger ? `${styles.navBadge} ${styles.attn}` : styles.navBadge}>
      {item.badge}
    </span>
  );
}

export function Sidebar({ userName, userRole, navGroups, subscription: given = null }: SidebarProps) {
  // While everything is free for the launch there are no trial days to count down.
  const subscription = LAUNCH_FREE ? null : given;
  const { t } = useLocale();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <BrandMark size={28} className={styles.brandMark} />
        <div className={styles.brandName}>{BRAND_NAME}</div>
      </div>

      <div className={styles.workspaceSwitch}>
        <div>
          <div className={styles.wsLabel}>{t.workspace.modeLabel}</div>
          <div className={styles.wsValue}>
            <span className={styles.wsDot} />
            {userRole === "FREELANCER" ? t.workspace.freelancer : t.workspace.agency}
          </div>
        </div>
      </div>

      {navGroups.map((group) => (
        <nav className={styles.navGroup} key={group.labelKey}>
          <div className={styles.navGroupLabel}>{t.nav.groups[group.labelKey]}</div>
          {group.items.map((item) =>
            item.path ? (
              <NavLink
                key={item.labelKey}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  isActive ? `${styles.navItem} ${styles.active}` : styles.navItem
                }
              >
                <item.icon width={16} height={16} />
                {t.nav.items[item.labelKey]}
                <NavBadge item={item} />
              </NavLink>
            ) : (
              <div
                key={item.labelKey}
                className={`${styles.navItem} ${styles.disabled}`}
                aria-disabled="true"
                title={t.sidebar.disabledTooltip}
              >
                <item.icon width={16} height={16} />
                {t.nav.items[item.labelKey]}
                <span className={styles.soon}>{t.sidebar.comingSoonBadge}</span>
              </div>
            ),
          )}
        </nav>
      ))}

      {subscription && subscription.status !== "ACTIVE" && subscription.status !== "FREE" && (
        <NavLink
          to="/plan"
          className={
            subscription.status === "EXPIRED"
              ? `${styles.trialPill} ${styles.trialExpired}`
              : styles.trialPill
          }
        >
          {subscription.status === "TRIAL"
            ? interpolate(t.sidebar.trialPillTemplate, { count: subscription.daysLeft })
            : t.sidebar.trialExpiredPill}
        </NavLink>
      )}

      <div
        className={
          subscription && subscription.status !== "ACTIVE" && subscription.status !== "FREE"
            ? `${styles.sidebarFoot} ${styles.afterPill}`
            : styles.sidebarFoot
        }
      >
        <div className={styles.avatar}>{initials(userName)}</div>
        <div>
          <div className={styles.userName}>{userName}</div>
          <div className={styles.userRole}>{t.role[userRole]}</div>
        </div>
      </div>
    </aside>
  );
}
