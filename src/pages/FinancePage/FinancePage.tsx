import { useCallback, useState } from "react";
import { loadErrorReason } from "../../i18n/apiErrorMessage";
import { useQueryClient } from "@tanstack/react-query";
import {
  getPaymentSettings,
  paymentSettingsQueryKey,
  type FinanceEntry,
  type UpdateFinanceEntryPayload,
} from "../../api/finance";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "../../atoms/icons/icons";
import { useAuth } from "../../hooks/useAuth";
import { TaxPanel } from "../../organisms/TaxPanel/TaxPanel";
import { useToday } from "../../hooks/useToday";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { CashFlowChart } from "../../organisms/CashFlowChart/CashFlowChart";
import { ConfirmationDialog } from "../../organisms/ConfirmationDialog/ConfirmationDialog";
import { FinanceEntryDrawer } from "../../organisms/FinanceEntryDrawer/FinanceEntryDrawer";
import { FinanceRegister } from "../../organisms/FinanceRegister/FinanceRegister";
import { FinanceStatCards } from "../../organisms/FinanceStatCards/FinanceStatCards";
import { FinanceProjects, type EntryPreset } from "../../organisms/FinanceProjects/FinanceProjects";
import { PendingPayments } from "../../organisms/FinanceProjects/PendingPayments";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import { monthOf, monthTitle, shiftMonth } from "../../utils/calendarDays";
import { downloadPdf } from "../../utils/downloadPdf";
import { buildInvoicePdf, invoicePdfFilename } from "../../utils/invoicePdf/buildInvoicePdf";
import { formatMoney } from "../../utils/money";
import { defaultDateFor } from "./entryDefaults";
import styles from "./FinancePage.module.css";
import { useFinance } from "./useFinance";
import {
  useCreateFinanceEntry,
  useDeleteFinanceEntry,
  useRemindClient,
  useRepeatProjectMonth,
  useUpdateFinanceEntry,
  useUpdatePaymentStatus,
} from "./useFinanceMutations";

export function FinancePage() {
  const { t, locale } = useLocale();
  // READ opens the register but not its writes — the backend rejects them
  // either way (FinanceService); this just doesn't offer buttons that would 403.
  const { canEdit: canEditSection, user } = useAuth();
  const canEdit = canEditSection("FINANCE");
  const today = useToday();

  const [month, setMonth] = useState(() => monthOf(new Date()));
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [preset, setPreset] = useState<EntryPreset | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [repeatingKey, setRepeatingKey] = useState<string | null>(null);
  const [repeatNotes, setRepeatNotes] = useState<Record<string, string>>({});
  const [editingEntry, setEditingEntry] = useState<FinanceEntry | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [entryPendingDeletion, setEntryPendingDeletion] = useState<FinanceEntry | null>(null);

  const { data, isLoading, isError, error, refetch } = useFinance(month, selectedClientId, null);

  usePageHeader({
    title: t.financePage.title,
    subtitle: data
      ? interpolate(t.financePage.subtitleTemplate, { profit: formatMoney(data.summary.netProfit) })
      : "",
  });

  const openCreateDrawer = useCallback(() => {
    setEditingEntry(null);
    setPreset(null);
    setIsDrawerOpen(true);
  }, []);

  usePageFab(canEdit ? { label: t.financePage.newEntryButton, onClick: openCreateDrawer } : null);

  const createEntry = useCreateFinanceEntry();
  const updateEntry = useUpdateFinanceEntry();
  const markPaid = useUpdatePaymentStatus();
  const deleteEntry = useDeleteFinanceEntry();
  const remindClient = useRemindClient();
  const repeatMonth = useRepeatProjectMonth();
  const queryClient = useQueryClient();

  const downloadInvoice = useCallback(
    async (entry: FinanceEntry) => {
      const settings = await queryClient.fetchQuery({
        queryKey: paymentSettingsQueryKey,
        queryFn: getPaymentSettings,
      });
      const clientName = entry.clientName ?? entry.counterparty ?? "";
      await downloadPdf(
        buildInvoicePdf({
          issuerName: settings.issuerName ?? "",
          clientName,
          title: entry.title,
          invoiceNumber: entry.invoiceNumber,
          amount: entry.amount,
          currency: entry.currency,
          issueDate: entry.entryDate,
          dueDate: entry.dueDate,
          paid: entry.paymentStatus === "PAID",
          paymentDetails: settings.paymentDetails,
          t,
        }),
        invoicePdfFilename(clientName, entry.invoiceNumber, entry.entryDate),
      );
    },
    [queryClient, t],
  );

  const clients = data?.clients ?? [];
  const selectedClientName = clients.find((client) => client.id === selectedClientId)?.name;
  const clientFilterLabel = interpolate(t.financePage.clientFilterLabelTemplate, {
    name: selectedClientName ?? t.financePage.allClients,
  });

  function openEntry(entry: FinanceEntry) {
    setEditingEntry(entry);
    setPreset(null);
    setIsDrawerOpen(true);
  }

  function openPreset(next: EntryPreset) {
    setEditingEntry(null);
    setPreset(next);
    setIsDrawerOpen(true);
  }

  async function toggleStatus(entry: FinanceEntry) {
    setBusyId(entry.id);
    try {
      await markPaid.mutateAsync({
        id: entry.id,
        paymentStatus: entry.paymentStatus === "PAID" ? "PENDING" : "PAID",
      });
    } catch {
      window.alert(t.financeProjects.statusError);
    } finally {
      setBusyId(null);
    }
  }

  async function repeatProject(clientId: string | null) {
    const key = clientId ?? "";
    setRepeatingKey(key);
    try {
      const result = await repeatMonth.mutateAsync({ clientId, month });
      const monthName = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "uk-UA", {
        month: "long",
        timeZone: "UTC",
      }).format(new Date(`${result.month}-01T00:00:00Z`));
      setRepeatNotes((notes) => ({
        ...notes,
        [key]:
          result.created > 0
            ? interpolate(t.financeProjects.repeatedTemplate, { month: monthName, count: result.created })
            : t.financeProjects.repeatedNone,
      }));
    } catch (error) {
      setRepeatNotes((notes) => ({ ...notes, [key]: loadErrorReason(error, t) }));
    } finally {
      setRepeatingKey(null);
    }
  }

  async function handleSubmit(payload: UpdateFinanceEntryPayload) {
    if (editingEntry) {
      await updateEntry.mutateAsync({ id: editingEntry.id, payload });
    } else {
      await createEntry.mutateAsync(payload);
    }
    setIsDrawerOpen(false);
  }

  async function handleMarkPaid(entry: FinanceEntry) {
    await markPaid.mutateAsync({ id: entry.id, paymentStatus: "PAID" });
    setIsDrawerOpen(false);
  }

  async function handleConfirmDeletion() {
    if (!entryPendingDeletion) return;
    await deleteEntry.mutateAsync(entryPendingDeletion.id);
    setEntryPendingDeletion(null);
    setIsDrawerOpen(false);
  }

  return (
    <div className={styles.page}>
      {/* The toolbar renders in every state below — loading, empty and failed
          alike. Navigating away is how somebody leaves a month that would not
          load, so a state that replaces its own navigation traps them. */}
      <div className={styles.toolbar}>
        <div className={styles.monthNav}>
          <button
            type="button"
            className={styles.navBtn}
            aria-label={t.financePage.previousMonth}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeftIcon width={14} height={14} />
          </button>
          <span className={styles.monthLabel}>{monthTitle(month, locale)}</span>
          <button
            type="button"
            className={styles.navBtn}
            aria-label={t.financePage.nextMonth}
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <ChevronRightIcon width={14} height={14} />
          </button>
        </div>

        <div className={styles.spacer} />

        <label className={styles.clientFilter}>
          <span className={styles.clientFilterText}>{clientFilterLabel}</span>
          <ChevronDownIcon width={12} height={12} />
          <select
            value={selectedClientId ?? ""}
            onChange={(event) => setSelectedClientId(event.target.value || null)}
            aria-label={clientFilterLabel}
          >
            <option value="">{t.financePage.allClients}</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>

        {canEdit && (
          <button type="button" className={styles.newEntryBtn} onClick={openCreateDrawer}>
            <PlusIcon width={15} height={15} />
            {t.financePage.newEntryButton}
          </button>
        )}
      </div>

      {isLoading && <div className={styles.state}>{t.financePage.loading}</div>}

      {isError && (
        <div className={styles.state}>
          <p>
            {t.financePage.loadErrorPrefix}
            {`: ${loadErrorReason(error, t)}`}
          </p>
          <button type="button" onClick={() => refetch()} className={styles.retry}>
            {t.financePage.retry}
          </button>
        </div>
      )}

      {data && (
        <>
          <FinanceStatCards summary={data.summary} />
          <FinanceProjects
            entries={data.entries}
            month={month}
            locale={locale}
            canEdit={canEdit}
            canPayTeam={user?.role !== "FREELANCER"}
            busyId={busyId}
            repeatingKey={repeatingKey}
            repeatNotes={repeatNotes}
            onAdd={openPreset}
            onEdit={openEntry}
            onToggle={toggleStatus}
            onRepeat={repeatProject}
          />
          <PendingPayments entries={data.entries} onOpen={openEntry} />
          {(user?.role === "OWNER" || user?.role === "FREELANCER") && <TaxPanel />}
          {/* The full register and the chart stay one tap away for whoever wants every line. */}
          <button type="button" className={styles.showAll} aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
            {showAll ? t.financeProjects.hideAll : t.financeProjects.showAll}
          </button>
          {showAll && (
            <>
              <CashFlowChart flow={data.flow} />
              <FinanceRegister entries={data.entries} onSelectEntry={openEntry} />
            </>
          )}
        </>
      )}

      {/* Mounted only for a member who may write: the drawer is a form, and an
          unreachable form is still a form somebody can tab into. */}
      {canEdit && (
        <FinanceEntryDrawer
          role={user?.role}
          open={isDrawerOpen}
          entry={editingEntry}
          clients={clients}
          members={data?.members ?? []}
          defaultClientId={selectedClientId}
          defaultDate={defaultDateFor(month, today)}
          preset={preset}
          isSubmitting={createEntry.isPending || updateEntry.isPending}
          isMarkingPaid={markPaid.isPending}
          onSubmit={handleSubmit}
          onMarkPaid={handleMarkPaid}
          onDelete={setEntryPendingDeletion}
          onRemindClient={(entry) => remindClient.mutateAsync(entry.id)}
          onDownloadInvoice={downloadInvoice}
          onClose={() => setIsDrawerOpen(false)}
        />
      )}

      <ConfirmationDialog
        open={entryPendingDeletion !== null}
        title={t.financePage.deleteConfirmTitle}
        message={interpolate(t.financePage.deleteConfirmMessageTemplate, {
          title: entryPendingDeletion?.title ?? "",
        })}
        isConfirming={deleteEntry.isPending}
        onConfirm={handleConfirmDeletion}
        onCancel={() => setEntryPendingDeletion(null)}
      />
    </div>
  );
}
