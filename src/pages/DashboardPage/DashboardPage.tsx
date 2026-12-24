import { useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  dashboardOrderQueryKey,
  getDashboardOrder,
  resolveOrder,
  rowsOf,
  saveDashboardOrder,
  type DashboardBlock,
} from "../../api/dashboardOrder";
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
import { DashboardOrderEditor } from "./DashboardOrderEditor";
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
  usePageHeader({
    title: t.dashboardPage.title,
    subtitle: data ? `${data.dateLabel} · ${data.greeting}` : "",
  });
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
  // Each person's own order of the blocks, kept on the server so it follows them to every device.
  const savedOrder = useQuery({
    queryKey: dashboardOrderQueryKey,
    queryFn: getDashboardOrder,
    retry: false,
  });
  const [editingOrder, setEditingOrder] = useState(false);
  const saveOrder = useMutation({
    mutationFn: saveDashboardOrder,
    onSuccess: (result) => {
      queryClient.setQueryData(dashboardOrderQueryKey, result);
      setEditingOrder(false);
    },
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

  // The agency's income is the owner's. A team member has no revenue to show, so the block is
  // absent rather than an empty box; the same goes for finance and the team's load.
  const blocks: Partial<Record<DashboardBlock, ReactNode>> = {
    today: <TodayPanel items={data.today ?? []} />,
    revenue: data.revenue ? <RevenueHero revenue={data.revenue} /> : undefined,
    attention: <AttentionList items={data.attentionItems} />,
    content: canView("CONTENT") ? <ContentPlanStrip days={data.contentPlanWeek} /> : undefined,
    finance: showFinance ? <FinanceStrip summary={data.financeSummary} /> : undefined,
    team: showTeamWorkload ? <TeamWorkload members={data.teamWorkload} /> : undefined,
    events: (
      <EventLedger
        entries={data.eventLedger}
        onAdd={openAddEvent}
        onDelete={(id) => removeEvent.mutate(id)}
      />
    ),
  };
  const visible = resolveOrder(savedOrder.data?.order).filter(
    (block) => blocks[block] !== undefined,
  );

  return (
    <div className={styles.page}>
      {ownsTenant && <FirstStepsPanel />}

      {rowsOf(visible).map((row) => (
        <div
          key={row.blocks.join("-")}
          className={styles.row}
          style={{ "--row-columns": row.columns } as CSSProperties}
        >
          {row.blocks.map((block) => (
            <div key={block} className={styles.cell}>
              {blocks[block]}
            </div>
          ))}
        </div>
      ))}

      {editingOrder ? (
        <DashboardOrderEditor
          visible={visible}
          saving={saveOrder.isPending}
          error={saveOrder.isError}
          onSave={(order) => saveOrder.mutate(order)}
          onCancel={() => setEditingOrder(false)}
        />
      ) : (
        <button type="button" className={styles.orderOpen} onClick={() => setEditingOrder(true)}>
          {t.dashboardPage.order.open}
        </button>
      )}

      {addingEvent && (
        <AddEventDialog canPickClient={canView("CLIENTS")} onClose={() => setAddingEvent(false)} />
      )}
    </div>
  );
}
