import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteEvent } from "../../api/events";
import { useAuth } from "../../hooks/useAuth";
import { loadErrorReason } from "../../i18n/apiErrorMessage";
import { useLocale } from "../../i18n/useLocale";
import { AddEventDialog } from "../../organisms/AddEventDialog/AddEventDialog";
import { AttentionList } from "../../organisms/AttentionList/AttentionList";
import { ContentPlanStrip } from "../../organisms/ContentPlanStrip/ContentPlanStrip";
import { EventLedger } from "../../organisms/EventLedger/EventLedger";
import { FirstStepsPanel } from "../../organisms/FirstStepsPanel/FirstStepsPanel";
import { FinanceStrip } from "../../organisms/FinanceStrip/FinanceStrip";
import { RevenueHero } from "../../organisms/RevenueHero/RevenueHero";
import { TeamWorkload } from "../../organisms/TeamWorkload/TeamWorkload";
import { TodayPanel } from "../../organisms/TodayPanel/TodayPanel";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import styles from "./DashboardPage.module.css";
import { useDashboardOverview } from "./useDashboardOverview";

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useDashboardOverview();
  const { t } = useLocale();
  const { user, canView } = useAuth();
  // The Overview's money and team panels are the owner's (and a freelancer's
  // own money). The team sees their tasks there: the owner's call, Dec 20.
  // The backend already sends no team load to anyone else; this keeps the
  // panel from rendering as an empty box in the layout.
  const ownsTenant = user?.role === "OWNER" || user?.role === "FREELANCER";
  const showTeamWorkload = user?.role === "OWNER";
  const showFinance = ownsTenant && canView("FINANCE");
  usePageHeader({ title: t.dashboardPage.title, subtitle: data ? `${data.dateLabel} · ${data.greeting}` : "" });
  const [addingEvent, setAddingEvent] = useState(false);
  const openAddEvent = useCallback(() => setAddingEvent(true), []);
  // On a phone, «+» on the Overview adds an event; anyone on the team may.
  usePageFab({ label: t.eventLedger.add, onClick: openAddEvent });
  const queryClient = useQueryClient();
  const removeEvent = useMutation({
    mutationFn: deleteEvent,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    onError: () => window.alert(t.eventLedger.deleteError),
  });

  if (isLoading) {
    return <div className={styles.state}>{t.dashboardPage.loading}</div>;
  }

  if (isError || !data) {
    return (
      <div className={styles.state}>
        <p>
          {t.dashboardPage.loadErrorPrefix}
          {loadErrorReason(error, t)}
        </p>
        <button type="button" onClick={() => refetch()} className={styles.retry}>
          {t.dashboardPage.retry}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {ownsTenant && <FirstStepsPanel />}
      <TodayPanel items={data.today ?? []} />

      {/* The agency's income is the owner's. A team member has no revenue to show,
          so the panel is absent rather than an empty box, and the attention list
          takes the full row. */}
      <div className={data.revenue ? styles.gridHero : styles.gridHeroSingle}>
        {data.revenue && <RevenueHero revenue={data.revenue} />}
        <AttentionList items={data.attentionItems} />
      </div>

      <div
        className={
          showTeamWorkload && showFinance
            ? styles.gridStrip
            : showTeamWorkload || showFinance
              ? styles.gridStripPair
              : styles.gridHeroSingle
        }
      >
        {canView("CONTENT") && <ContentPlanStrip days={data.contentPlanWeek} />}
        {showFinance && <FinanceStrip summary={data.financeSummary} />}
        {showTeamWorkload && <TeamWorkload members={data.teamWorkload} />}
      </div>

      <EventLedger
        entries={data.eventLedger}
        onAdd={openAddEvent}
        onDelete={(id) => removeEvent.mutate(id)}
      />

      {addingEvent && <AddEventDialog canPickClient={canView("CLIENTS")} onClose={() => setAddingEvent(false)} />}
    </div>
  );
}
