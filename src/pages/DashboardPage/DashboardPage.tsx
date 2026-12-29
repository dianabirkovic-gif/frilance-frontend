import { Fragment, useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  dashboardOrderQueryKey,
  getDashboardOrder,
  resolveOrder,
  blockShare,
  DEFAULT_DASHBOARD_ORDER,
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
import { FirstStepsPanel } from "../../organisms/FirstStepsPanel/FirstStepsPanel";
import { FinanceStrip } from "../../organisms/FinanceStrip/FinanceStrip";
import { RevenueHero } from "../../organisms/RevenueHero/RevenueHero";
import { TeamWorkload } from "../../organisms/TeamWorkload/TeamWorkload";
import { TodayPanel } from "../../organisms/TodayPanel/TodayPanel";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { EventLedgerBlock } from "./EventLedgerBlock";
import styles from "./DashboardPage.module.css";
import { useListReorder } from "./useListReorder";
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
  // Diana, Dec 29: hold a block and drag it. While arranging, every block folds into a short card
  // in one column, so nothing has to be dragged across a whole screen; «Готово» saves the order.
  const [arrangeOrder, setArrangeOrder] = useState<DashboardBlock[] | null>(null);
  const saveOrder = useMutation({
    mutationFn: saveDashboardOrder,
    onSuccess: (result) => {
      queryClient.setQueryData(dashboardOrderQueryKey, result);
      setArrangeOrder(null);
    },
  });
  const visibleOrder = resolveOrder(savedOrder.data?.order).filter((block) =>
    isBlockShown(block, {
      hasRevenue: Boolean(data?.revenue),
      canContent: canView("CONTENT"),
      showFinance,
      showTeamWorkload,
    }),
  );
  const arranging = arrangeOrder !== null;
  const order = arrangeOrder ?? visibleOrder;
  const { itemProps, dragging } = useListReorder(order, setArrangeOrder, () =>
    setArrangeOrder((current) => current ?? visibleOrder),
  );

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
      <EventLedgerBlock
        current={data.eventLedger}
        onAdd={openAddEvent}
        onDelete={(id) => removeEvent.mutate(id)}
      />
    ),
  };

  return (
    <div className={styles.page}>
      {ownsTenant && <FirstStepsPanel />}

      {arranging && (
        <div className={styles.arrangeBar} role="region" aria-label={t.dashboardPage.order.title}>
          <p className={styles.orderHint}>{t.dashboardPage.order.hint}</p>
          {saveOrder.isError && (
            <p className={styles.orderError} role="alert">
              {t.dashboardPage.order.error}
            </p>
          )}
          <div className={styles.orderActions}>
            <button
              type="button"
              className={styles.retry}
              onClick={() =>
                setArrangeOrder(DEFAULT_DASHBOARD_ORDER.filter((block) => order.includes(block)))
              }
            >
              {t.dashboardPage.order.reset}
            </button>
            <button type="button" className={styles.retry} onClick={() => setArrangeOrder(null)}>
              {t.dashboardPage.order.cancel}
            </button>
            <button
              type="button"
              className={styles.orderSave}
              disabled={saveOrder.isPending}
              onClick={() => saveOrder.mutate(order)}
            >
              {t.dashboardPage.order.save}
            </button>
          </div>
        </div>
      )}

      {/* One flat list of blocks, so a block stays the same element while it folds and moves.
          Rows are made by breaks between them; while arranging, each block is a full-width card. */}
      <div className={arranging ? `${styles.blocks} ${styles.arranging}` : styles.blocks}>
        {layoutOf(order, arranging).map(({ block, grow, breakAfter }, index) => {
          const moving = dragging?.index === index;
          return (
            <Fragment key={block}>
              <div
                {...itemProps(index, "handle")}
                className={moving ? `${styles.cell} ${styles.cellMoving}` : styles.cell}
                style={
                  {
                    "--cell-grow": grow,
                    transform: moving ? `translateY(${dragging.offset}px)` : undefined,
                  } as CSSProperties
                }
              >
                {arranging ? (
                  <div className={styles.arrangeCard}>
                    <span className={styles.orderGrip} aria-hidden="true">
                      ⋮⋮
                    </span>
                    <span className={styles.orderName}>{t.dashboardPage.order.blocks[block]}</span>
                    <span className={styles.orderButtons}>
                      <button
                        type="button"
                        aria-label={`${t.dashboardPage.order.up}: ${t.dashboardPage.order.blocks[block]}`}
                        disabled={index === 0}
                        onClick={() => setArrangeOrder(swap(order, index, index - 1))}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`${t.dashboardPage.order.down}: ${t.dashboardPage.order.blocks[block]}`}
                        disabled={index === order.length - 1}
                        onClick={() => setArrangeOrder(swap(order, index, index + 1))}
                      >
                        ↓
                      </button>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-drag-handle
                    className={styles.dragHandle}
                    aria-label={`${t.dashboardPage.order.open}: ${t.dashboardPage.order.blocks[block]}`}
                    onClick={() => setArrangeOrder(visibleOrder)}
                  >
                    ⋮⋮
                  </button>
                )}
                <div className={styles.cellBody} hidden={arranging}>
                  {blocks[block]}
                </div>
              </div>
              {breakAfter && <div className={styles.rowBreak} aria-hidden="true" />}
            </Fragment>
          );
        })}
      </div>

      {/* Diana, Dec 29: under all the blocks, out of the way. */}
      {!arranging && (
        <button
          type="button"
          className={styles.orderOpen}
          onClick={() => setArrangeOrder(visibleOrder)}
        >
          {t.dashboardPage.order.open}
        </button>
      )}

      {addingEvent && (
        <AddEventDialog canPickClient={canView("CLIENTS")} onClose={() => setAddingEvent(false)} />
      )}
    </div>
  );
}

function swap(order: DashboardBlock[], from: number, to: number): DashboardBlock[] {
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function isBlockShown(
  block: DashboardBlock,
  can: {
    hasRevenue: boolean;
    canContent: boolean;
    showFinance: boolean;
    showTeamWorkload: boolean;
  },
): boolean {
  if (block === "revenue") return can.hasRevenue;
  if (block === "content") return can.canContent;
  if (block === "finance") return can.showFinance;
  if (block === "team") return can.showTeamWorkload;
  return true;
}

/**
 * The flat list's layout: each block's share of its desktop row (from `rowsOf`) and whether a
 * row ends after it. While arranging every block takes a row of its own.
 */
function layoutOf(
  order: DashboardBlock[],
  arranging: boolean,
): { block: DashboardBlock; grow: number; breakAfter: boolean }[] {
  return rowsOf(order).flatMap((row, rowIndex, rows) => {
    return row.blocks.map((block, index) => ({
      block,
      grow: row.blocks.length === 1 ? 1 : blockShare(block),
      breakAfter: arranging ? false : index === row.blocks.length - 1 && rowIndex < rows.length - 1,
    }));
  });
}
