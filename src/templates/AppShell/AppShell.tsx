import { useMemo } from "react";
import { Outlet } from "react-router-dom";
import {
  visibleMobileTabItems,
  visibleMobileTrailingTabItems,
  visibleNavGroups,
} from "../../config/navItems/navItems";
import { IS_NATIVE_APP } from "../../config/platform";
import { useAuth } from "../../hooks/useAuth";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useSubscription } from "../../hooks/useSubscription";
import { MobileHeader } from "../../organisms/MobileHeader/MobileHeader";
import { MobileTabBar } from "../../molecules/MobileTabBar/MobileTabBar";
import { Sidebar } from "../../organisms/Sidebar/Sidebar";
import { Topbar } from "../../organisms/Topbar/Topbar";
import { PageFabProvider } from "./PageFabContext";
import { PageHeaderProvider, useCurrentPageHeader } from "./PageHeaderContext";
import styles from "./AppShell.module.css";

/**
 * Structural nav chrome only (sidebar+topbar vs. header+tab bar) branches on
 * viewport width, per frontend CLAUDE.md "Responsive strategy" — page
 * content itself (DashboardPage and friends) stays one component per route
 * and reflows via CSS, it does not branch here too.
 *
 * The title/subtitle shown in the Topbar/MobileHeader come from
 * `PageHeaderContext` — each page calls `usePageHeader` with its own data,
 * so this template doesn't need to know about any specific page's query.
 */
export function AppShell() {
  return (
    <PageHeaderProvider>
      <PageFabProvider>
        <AppShellChrome />
      </PageFabProvider>
    </PageHeaderProvider>
  );
}

function AppShellChrome() {
  const isDesktop = useMediaQuery(`(min-width: 900px)`);
  const { user, canView, canManageTeam } = useAuth();
  // OWNER and FREELANCER are the tenant; everyone else was invited into it and is paid by it.
  const isTeamMember = user?.role !== undefined && user.role !== "OWNER" && user.role !== "FREELANCER";
  const { title, subtitle } = useCurrentPageHeader();
  // The sidebar's trial pill. Loading or failed simply means no pill — the shell never waits on it.
  const { data: subscription } = useSubscription();
  const userName = user?.fullName ?? "";
  const userRole = user?.role ?? "FREELANCER";

  // The one place the nav is filtered by the owner's grants; both shells render
  // from the same result (see `visibleNavGroups`).
  const navGroups = useMemo(() => visibleNavGroups(canView, canManageTeam, isTeamMember), [canView, canManageTeam, isTeamMember]);
  const tabItems = useMemo(() => visibleMobileTabItems(canView, canManageTeam), [canView, canManageTeam]);
  const trailingTabItems = useMemo(
    () => visibleMobileTrailingTabItems(canView, canManageTeam, IS_NATIVE_APP),
    [canView, canManageTeam],
  );

  if (isDesktop) {
    return (
      <div className={styles.desktopShell}>
        <Sidebar userName={userName} userRole={userRole} navGroups={navGroups} subscription={subscription ?? null} />
        <div className={styles.main}>
          <Topbar title={title} subtitle={subtitle} />
          <div className={styles.content}>
            <Outlet />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.mobileShell}>
      <MobileHeader title={title} greeting={subtitle} userName={userName} />
      <main className={styles.mobileContent}>
        <Outlet />
      </main>
      <MobileTabBar navGroups={navGroups} tabItems={tabItems} trailingTabItems={trailingTabItems} />
    </div>
  );
}
