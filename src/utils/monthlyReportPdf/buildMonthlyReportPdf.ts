import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import type { ContentAnalytics } from "../../api/analytics";
import type { PostType } from "../../api/contentPlan";
import type { Analytics } from "../../api/targetAds";
import type { Dictionary } from "../../i18n/dictionary";
import { interpolate } from "../../i18n/interpolate";
import {
  COLOR,
  TABLE_LAYOUT,
  formatLongDate,
  hasAdReportData,
  money,
  num,
  section,
  th,
  tile,
  totalsGrid,
  unitMoney,
} from "../adReportPdf/buildAdReportPdf";
import { formatCount } from "../adMetrics";
import { toIsoDate } from "../calendarDays";

export interface MonthlyReportInput {
  clientName: string;
  /** `YYYY-MM`. */
  month: string;
  /** The month as people read it («Грудень 2026»), from `monthTitle`. */
  monthLabel: string;
  content: ContentAnalytics;
  /** Null when the person can't see ads or the client has none this month. */
  ads: Analytics | null;
  generatedAt: Date;
  t: Dictionary;
}

/** Whether the month has anything to send: a post or an ad. */
export function hasMonthlyReportData(content: ContentAnalytics, ads: Analytics | null): boolean {
  return content.totals.planned > 0 || (ads !== null && hasAdReportData(ads));
}

/**
 * «Звіти» → the monthly report a client gets (Diana, Dec 29): what was planned
 * and published that month, how the client's approvals went, and the ads. It is
 * addressed to the client, so nothing internal: no authors, notes or team names.
 */
export function buildMonthlyReportPdf({
  clientName,
  monthLabel,
  content,
  ads,
  generatedAt,
  t,
}: MonthlyReportInput): TDocumentDefinitions {
  const pdf = t.reportsPage.pdf;
  const totals = content.totals;
  const stars = totals.averageRating === null ? "—" : `${totals.averageRating.toFixed(1)} / 3`;
  const firstTime =
    totals.sentToClient === 0
      ? "—"
      : interpolate(t.analyticsPage.approvedFirstTimeTemplate, {
          count: totals.approvedFirstTime,
          sent: totals.sentToClient,
        });

  const publishedRows = content.published.map((post): Content[] => [
    { text: formatLongDate(post.date, t), fontSize: 9 },
    { text: post.title, bold: true, fontSize: 9 },
    { text: t.postType[post.type as PostType] ?? post.type, fontSize: 9 },
    // The PDF font has no star glyph: a rating prints as «2 / 3».
    num(post.rating === null ? "—" : `${post.rating} / 3`),
  ]);

  const adsContent: Content[] =
    ads && hasAdReportData(ads)
      ? [
          totalsGrid(ads.totals, t),
          {
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths: ["*", 70, 40, 56],
              body: [
                [
                  th(t.adReport.pdf.headers.campaign),
                  th(t.metrics.spend, true),
                  th(t.metrics.leads, true),
                  th(t.metrics.cpl, true),
                ],
                ...ads.byCampaign.map((row): Content[] => [
                  { text: row.name, bold: true, fontSize: 9 },
                  num(money(row.metrics.spend, t)),
                  num(formatCount(row.metrics.leads)),
                  num(unitMoney(row.metrics.cpl, t)),
                ]),
              ],
            },
            layout: TABLE_LAYOUT,
            margin: [0, 10, 0, 0],
          },
        ]
      : [{ text: pdf.noAds, color: COLOR.muted }];

  return {
    pageSize: "A4",
    pageMargins: [40, 48, 40, 54],
    info: { title: `${pdf.kicker} — ${clientName}`, author: "Vedy" },
    defaultStyle: { font: "Roboto", fontSize: 10, color: COLOR.ink, lineHeight: 1.15 },
    content: [
      {
        text: pdf.kicker.toUpperCase(),
        fontSize: 9,
        bold: true,
        color: COLOR.brand,
        characterSpacing: 1.5,
      },
      { text: clientName, fontSize: 22, bold: true, margin: [0, 4, 0, 2] },
      { text: monthLabel, color: COLOR.muted },
      {
        canvas: [
          { type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: COLOR.brand },
        ],
        margin: [0, 10, 0, 4],
      },

      section(pdf.contentSection),
      {
        columns: [
          tile(pdf.planned, formatCount(totals.planned)),
          tile(pdf.published, formatCount(totals.published)),
          tile(pdf.approvedFirstTime, firstTime),
          tile(pdf.averageRating, stars),
        ],
        columnGap: 8,
      },

      section(pdf.publishedSection),
      publishedRows.length > 0
        ? {
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths: [70, "*", 60, 40],
              body: [
                [th(pdf.date), th(pdf.post), th(pdf.format), th(pdf.rating, true)],
                ...publishedRows,
              ],
            },
            layout: TABLE_LAYOUT,
          }
        : { text: pdf.noPublished, color: COLOR.muted },

      section(pdf.adsSection),
      ...adsContent,
    ],
    footer: (currentPage: number, pageCount: number): Content => ({
      columns: [
        {
          text: pdf.generatedTemplate.replace("{date}", formatLongDate(toIsoDate(generatedAt), t)),
          fontSize: 8,
          color: COLOR.muted,
        },
        {
          text: `${currentPage} / ${pageCount}`,
          alignment: "right",
          fontSize: 8,
          color: COLOR.muted,
        },
      ],
      margin: [40, 18, 40, 0],
    }),
  };
}

/** `monthly-report-muse23-2026-12.pdf`. */
export function monthlyReportPdfFilename(clientName: string, month: string): string {
  const slug = clientName
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9а-яіїєґ]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return `monthly-report-${slug || "client"}-${month}.pdf`;
}
