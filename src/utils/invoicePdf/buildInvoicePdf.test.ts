import { describe, expect, it } from "vitest";
import { uk } from "../../i18n/locales/uk";
import { buildInvoicePdf, invoiceMoney, invoicePdfFilename, type InvoicePdfInput } from "./buildInvoicePdf";

function input(overrides: Partial<InvoicePdfInput> = {}): InvoicePdfInput {
  return {
    issuerName: "Money Agency",
    clientName: "Кав’ярня Зерно",
    title: "SMM за грудень",
    invoiceNumber: "0141",
    amount: 12000,
    currency: "UAH",
    issueDate: "2026-12-15",
    dueDate: "2026-12-25",
    paid: false,
    paymentDetails: "ФОП Тест\nIBAN UA00 0000",
    t: uk,
    ...overrides,
  };
}

/** Every string in the definition, so a test reads what the PDF would print. */
function textOf(value: unknown): string {
  return JSON.stringify(value);
}

describe("buildInvoicePdf", () => {
  it("prints the number, both parties, the service, the dates and where to pay", () => {
    const text = textOf(buildInvoicePdf(input()).content);

    expect(text).toContain("Рахунок № 0141");
    expect(text).toContain("Money Agency");
    expect(text).toContain("Кав’ярня Зерно");
    expect(text).toContain("SMM за грудень");
    expect(text).toContain("Дата: 15.12.2026");
    expect(text).toContain("Сплатити до: 25.12.2026");
    expect(text).toContain("IBAN UA00 0000");
    expect(text).not.toContain(uk.invoicePdf.paid.toUpperCase());
  });

  it("writes the hryvnia as a word, never the sign the font lacks", () => {
    expect(invoiceMoney(12000, "UAH", uk)).toMatch(/грн$/);
    expect(invoiceMoney(500, "USD", uk)).toMatch(/USD$/);
    expect(textOf(buildInvoicePdf(input()))).not.toContain("₴");
  });

  it("marks a paid invoice and drops its deadline", () => {
    const text = textOf(buildInvoicePdf(input({ paid: true })).content);

    expect(text).toContain(uk.invoicePdf.paid.toUpperCase());
    expect(text).not.toContain("Сплатити до");
  });

  it("falls back to a plain title and a note when the number or details are missing", () => {
    const text = textOf(buildInvoicePdf(input({ invoiceNumber: null, paymentDetails: null })).content);

    expect(text).toContain(`"${uk.invoicePdf.title}"`);
    expect(text).toContain(uk.invoicePdf.noPaymentDetails);
  });
});

describe("invoicePdfFilename", () => {
  it("names the file after the client and the number, or the date when there is none", () => {
    expect(invoicePdfFilename("Кав’ярня Зерно", "0141", "2026-12-15")).toBe("invoice-кав-ярня-зерно-0141.pdf");
    expect(invoicePdfFilename("Зерно", null, "2026-12-15")).toBe("invoice-зерно-2026-12-15.pdf");
    expect(invoicePdfFilename("", null, "2026-12-15")).toBe("invoice-client-2026-12-15.pdf");
  });
});
