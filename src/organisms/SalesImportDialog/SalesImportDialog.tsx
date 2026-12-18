import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "../../atoms/icons/icons";
import { apiErrorMessage } from "../../i18n/apiErrorMessage";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { useImportCampaignResults } from "../../pages/TargetPage/useTargetAds";
import type { CsvTable, DateFormat } from "../../utils/csvImport/adStatsImport";
import { MAX_IMPORT_FILE_BYTES } from "../../utils/csvImport/limits";
import { decodeCsvBytes, parseCsv } from "../../utils/csvImport/parseCsv";
import { autoMapSales, buildSalesRows, findSalesTable, type SalesMapping } from "../../utils/csvImport/salesImport";
import { formatCount } from "../../utils/adMetrics";
import { formatMoney } from "../../utils/money";
import styles from "../StatsImportDialog/StatsImportDialog.module.css";

const PREVIEW_ROWS = 6;

interface SalesImportDialogProps {
  open: boolean;
  campaignId: string | null;
  campaignName: string;
  onClose: () => void;
}

/**
 * «Завантажити файл продажів»: sales from a shop's or CRM's export, for projects
 * with many purchases a day. Everything up to the button happens in the browser,
 * so the member sees the days, sales and revenue before anything is sent; the
 * server saves all of them or none, and replaces a day it already has.
 */
export function SalesImportDialog({ open, campaignId, campaignName, onClose }: SalesImportDialogProps) {
  const { t } = useLocale();
  const importResults = useImportCampaignResults();
  const [table, setTable] = useState<CsvTable | null>(null);
  const [mapping, setMapping] = useState<SalesMapping | null>(null);
  const [dateFormat, setDateFormat] = useState<DateFormat>("auto");
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ created: number; updated: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    setTable(null);
    setMapping(null);
    setDateFormat("auto");
    setFileError(null);
    setError(null);
    setDone(null);
  }, [open, campaignId]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setTable(null);
    setMapping(null);
    setError(null);
    setDone(null);
    if (!file) return;
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setFileError(t.salesImport.fileTooLarge);
      return;
    }
    try {
      const parsed = findSalesTable(parseCsv(decodeCsvBytes(await file.arrayBuffer())));
      if (!parsed) {
        setFileError(t.salesImport.noTable);
        return;
      }
      setFileError(null);
      setTable(parsed);
      setMapping(autoMapSales(parsed.headers));
    } catch {
      setFileError(t.salesImport.fileUnreadable);
    }
  }

  const result = useMemo(
    () => (table && mapping ? buildSalesRows(table, mapping, dateFormat) : null),
    [table, mapping, dateFormat],
  );
  const totalSales = result?.rows.reduce((sum, row) => sum + row.sales, 0) ?? 0;
  const totalRevenue = result?.rows.reduce((sum, row) => sum + row.revenue, 0) ?? 0;
  const canImport = !!result && result.rows.length > 0 && !result.tooMany && !importResults.isPending && !done;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!campaignId || !result || !canImport) return;
    setError(null);
    try {
      setDone(await importResults.mutateAsync({ id: campaignId, rows: result.rows }));
    } catch (err) {
      setError(apiErrorMessage(err, t));
    }
  }

  const headerOptions = table?.headers.map((header, index) => ({ index, label: header.trim() || `#${index + 1}` })) ?? [];

  function columnSelect(field: keyof SalesMapping, emptyLabel: string) {
    if (!mapping) return null;
    return (
      <label className={styles.field}>
        <span>{t.salesImport.fields[field]}</span>
        <select
          value={mapping[field] ?? ""}
          onChange={(event) =>
            setMapping({ ...mapping, [field]: event.target.value === "" ? null : Number(event.target.value) })
          }
        >
          <option value="">{emptyLabel}</option>
          {headerOptions.map((option) => (
            <option key={option.index} value={option.index}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return createPortal(
    <>
      <div className={open ? `${styles.backdrop} ${styles.open}` : styles.backdrop} onClick={onClose} />
      <form
        className={open ? `${styles.dialog} ${styles.open}` : styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        aria-labelledby="sales-import-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className={styles.header}>
          <div id="sales-import-title" className={styles.title}>
            {t.salesImport.title} · {campaignName}
          </div>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label={t.statsImport.close}>
            <CloseIcon width={14} height={14} />
          </button>
        </div>

        <p className={styles.hint}>{t.salesImport.hint}</p>

        <label className={styles.field}>
          <span>{t.salesImport.fileLabel}</span>
          <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={handleFile} />
        </label>
        {fileError && (
          <div className={styles.error} role="alert">
            {fileError}
          </div>
        )}

        {table && mapping && (
          <>
            <div className={styles.sectionTitle}>{t.statsImport.mappingTitle}</div>
            <div className={styles.mapGrid}>
              {columnSelect("date", t.statsImport.notMapped)}
              {columnSelect("amount", t.statsImport.notMapped)}
              {columnSelect("count", t.salesImport.eachRowIsASale)}
              <label className={styles.field}>
                <span>{t.statsImport.dateFormatLabel}</span>
                <select value={dateFormat} onChange={(event) => setDateFormat(event.target.value as DateFormat)}>
                  <option value="auto">{t.statsImport.dateFormatAuto}</option>
                  <option value="us">{t.statsImport.dateFormatUs}</option>
                </select>
              </label>
            </div>

            {result && result.rows.length === 0 && (
              <p className={styles.error} role="alert">
                {t.salesImport.noRows}
              </p>
            )}
            {result && result.rows.length > 0 && (
              <>
                <p className={styles.summary}>
                  {interpolate(t.salesImport.summaryTemplate, {
                    days: result.rows.length,
                    sales: formatCount(totalSales),
                    revenue: formatMoney(totalRevenue),
                  })}
                </p>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>{t.salesImport.fields.date}</th>
                        <th>{t.metrics.sales}</th>
                        <th>{t.metrics.revenue}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows.slice(0, PREVIEW_ROWS).map((row) => (
                        <tr key={row.periodFrom}>
                          <td>{row.periodFrom}</td>
                          <td>{formatCount(row.sales)}</td>
                          <td>{formatMoney(row.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {result && result.skipped > 0 && (
              <p className={styles.muted}>{interpolate(t.statsImport.skippedTemplate, { count: result.skipped })}</p>
            )}
            {result && result.problemLines.length > 0 && (
              <p className={styles.notice} role="alert">
                {interpolate(t.salesImport.problemsTemplate, { lines: result.problemLines.slice(0, 10).join(", ") })}
              </p>
            )}
            {result?.tooMany && (
              <p className={styles.error} role="alert">
                {t.statsImport.tooMany}
              </p>
            )}
          </>
        )}

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}
        {done && (
          <p className={styles.success} role="status">
            {interpolate(t.salesImport.doneTemplate, { created: done.created, updated: done.updated })}
          </p>
        )}

        <div className={styles.actions}>
          <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={importResults.isPending}>
            {done ? t.statsImport.close : t.statsImport.cancel}
          </button>
          <button type="submit" className={styles.submitBtn} disabled={!canImport}>
            {importResults.isPending ? t.statsImport.submitLoading : t.salesImport.submit}
          </button>
        </div>
      </form>
    </>,
    document.body,
  );
}
