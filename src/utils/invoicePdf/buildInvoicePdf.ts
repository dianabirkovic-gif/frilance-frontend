import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import type { Dictionary } from "../../i18n/dictionary";
import { interpolate } from "../../i18n/interpolate";
import { formatDecimal } from "../adMetrics";
import { fromIsoDate } from "../calendarDays";

/**
 * Colours are literals here, not `var(--…)`: a PDF has no stylesheet. They are
 * the light-theme design tokens, the same as the ad report's.
 */
const COLOR = {
  brand: "#3e6549",
  ink: "#17140f",
  muted: "#6b675d",
  line: "#d9d5c8",
  headFill: "#eef2ee",
};

export interface InvoicePdfInput {
  /** Who the invoice is from: the agency's name, else the owner's. */
  issuerName: string | null;
  clientName: string;
  title: string;
  invoiceNumber: string | null;
  amount: number;
  currency: string;
  /** `YYYY-MM-DD`. */
  issueDate: string;
  /** `YYYY-MM-DD`, or null when no deadline was set. */
  dueDate: string | null;
  paid: boolean;
  /** The payment details exactly as the owner typed them in Налаштування. */
  paymentDetails: string | null;
  t: Dictionary;
}

/** 18.12.2026 — the usual way a date is written on a Ukrainian invoice. */
function invoiceDate(iso: string): string {
  const date = fromIsoDate(iso);
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${date.getFullYear()}`;
}

/**
 * The currency as a word, never the ₴ sign: the font embedded in the PDF has
 * no glyph for it, and a missing glyph prints as a box.
 */
export function invoiceMoney(amount: number, currency: string, t: Dictionary): string {
  const unit = currency === "UAH" ? t.invoicePdf.uah : currency;
  return `${formatDecimal(amount)} ${unit}`;
}

function party(label: string, value: string): Content {
  return {
    stack: [
      { text: label.toUpperCase(), fontSize: 7.5, bold: true, color: COLOR.muted, characterSpacing: 0.6 },
      { text: value, fontSize: 11, bold: true, margin: [0, 3, 0, 0] },
    ],
  };
}

/**
 * One invoice as a PDF the client can pay from or file: who it is from and to,
 * what it is for, the sum, the deadline and the payment details. Nothing
 * internal goes in (no note, no payment method, no team payouts). Pure data,
 * so it is testable without rendering a PDF.
 */
export function buildInvoicePdf(input: InvoicePdfInput): TDocumentDefinitions {
  const { t } = input;
  const copy = t.invoicePdf;
  const heading = input.invoiceNumber
    ? interpolate(copy.numberTemplate, { number: input.invoiceNumber })
    : copy.title;
  const total = invoiceMoney(input.amount, input.currency, t);

  const dates: Content[] = [{ text: `${copy.issuedLabel}: ${invoiceDate(input.issueDate)}`, color: COLOR.muted }];
  if (input.dueDate && !input.paid) {
    dates.push({ text: `${copy.dueLabel}: ${invoiceDate(input.dueDate)}`, bold: true, margin: [0, 2, 0, 0] });
  }

  const content: Content[] = [
    {
      columns: [
        { text: heading, fontSize: 22, bold: true },
        input.paid
          ? { text: copy.paid.toUpperCase(), alignment: "right", bold: true, color: COLOR.brand, fontSize: 12,
              margin: [0, 8, 0, 0] }
          : { text: "" },
      ],
    },
    { stack: dates, margin: [0, 6, 0, 0] },
    {
      canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: COLOR.brand }],
      margin: [0, 12, 0, 14],
    },
    {
      columns: [
        input.issuerName ? party(copy.fromLabel, input.issuerName) : { text: "" },
        party(copy.toLabel, input.clientName),
      ],
      columnGap: 24,
    },
    {
      margin: [0, 22, 0, 0],
      table: {
        headerRows: 1,
        widths: [24, "*", 120],
        body: [
          [
            { text: "№", bold: true, fontSize: 8, color: COLOR.brand },
            { text: copy.itemHeader, bold: true, fontSize: 8, color: COLOR.brand },
            { text: copy.amountHeader, bold: true, fontSize: 8, color: COLOR.brand, alignment: "right" },
          ],
          ["1", input.title, { text: total, alignment: "right" }],
        ],
      },
      layout: {
        fillColor: (row: number) => (row === 0 ? COLOR.headFill : null),
        hLineColor: () => COLOR.line,
        vLineWidth: () => 0,
        paddingTop: () => 6,
        paddingBottom: () => 6,
      },
    },
    {
      columns: [
        { text: "" },
        {
          width: "auto",
          stack: [
            { text: copy.totalLabel, fontSize: 9, color: COLOR.muted, alignment: "right" },
            { text: total, fontSize: 18, bold: true, alignment: "right", margin: [0, 2, 0, 0] },
          ],
        },
      ],
      margin: [0, 14, 0, 0],
    },
    { text: copy.paymentDetailsTitle, fontSize: 12, bold: true, color: COLOR.brand, margin: [0, 26, 0, 6] },
    input.paymentDetails
      ? { text: input.paymentDetails, lineHeight: 1.3 }
      : { text: copy.noPaymentDetails, color: COLOR.muted },
  ];

  return {
    pageSize: "A4",
    pageMargins: [40, 48, 40, 54],
    info: { title: `${heading} — ${input.clientName}`, author: input.issuerName ?? "Freelance OS" },
    defaultStyle: { font: "Roboto", fontSize: 10, color: COLOR.ink, lineHeight: 1.15 },
    content,
    footer: { text: copy.footer, alignment: "center", fontSize: 7.5, color: COLOR.muted, margin: [0, 20, 0, 0] },
  };
}

export function invoicePdfFilename(clientName: string, invoiceNumber: string | null, issueDate: string): string {
  const slug = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9а-яіїєґ]+/gi, "-")
      .replace(/^-+|-+$/g, "");
  const number = invoiceNumber ? slug(invoiceNumber) : "";
  return `invoice-${slug(clientName) || "client"}-${number || issueDate}.pdf`;
}
