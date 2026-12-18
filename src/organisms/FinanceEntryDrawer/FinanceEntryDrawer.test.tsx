import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import type { FinanceEntry } from "../../api/finance";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { FinanceEntryDrawer } from "./FinanceEntryDrawer";

function entry(overrides: Partial<FinanceEntry> = {}): FinanceEntry {
  return {
    id: "entry-1",
    type: "INCOME",
    direction: "IN",
    title: "Brookside Wellness — рахунок #0144",
    description: "Таргетована реклама",
    amount: 41000,
    currency: "UAH",
    clientId: "client-2",
    clientName: "Brookside Wellness",
    counterparty: null,
    entryDate: "2026-07-03",
    dueDate: "2026-07-10",
    paymentStatus: "PENDING",
    overdue: false,
    paymentMethod: "INVOICE",
    invoiceNumber: "0144",
    carriedOver: false,
    recipientUserId: null,
    clientRemindedAt: null,
    ...overrides,
  };
}

function renderDrawer(overrides: Partial<Parameters<typeof FinanceEntryDrawer>[0]> = {}) {
  const props = {
    open: true,
    entry: null as FinanceEntry | null,
    clients: [
      { id: "client-1", name: "MUSE'23" },
      { id: "client-2", name: "Brookside Wellness" },
    ],
    defaultClientId: null,
    members: [{ id: "member-1", name: "Оксана" }],
    defaultDate: "2026-07-15",
    isSubmitting: false,
    isMarkingPaid: false,
    onSubmit: vi.fn().mockResolvedValue(undefined),
    onMarkPaid: vi.fn().mockResolvedValue(undefined),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
  render(
    <LocaleProvider>
      <FinanceEntryDrawer {...props} />
    </LocaleProvider>,
  );
  return props;
}

describe("FinanceEntryDrawer", () => {
  it("opens blank on the viewed month's date when creating", () => {
    renderDrawer();

    expect(screen.getByText(uk.financeEntryDrawer.createTitle)).toBeInTheDocument();
    expect(screen.getByLabelText(uk.financeEntryDrawer.fields.entryDate)).toHaveValue("2026-07-15");
    expect(screen.getByLabelText(uk.financeEntryDrawer.fields.title)).toHaveValue("");
  });

  /** The sum at display size, where the client drawer puts an avatar — 12.7. */
  it("leads with the amount rather than the title when editing", () => {
    renderDrawer({ entry: entry() });

    expect(screen.getByText("+ ₴41 000")).toBeInTheDocument();
    expect(screen.getByLabelText(uk.financeEntryDrawer.fields.title)).toHaveValue(
      "Brookside Wellness — рахунок #0144",
    );
    expect(screen.getByLabelText(uk.financeEntryDrawer.fields.invoiceNumber)).toHaveValue("0144");
  });

  /** «Прострочено» is not a state anybody sets, so it is not on the stepper. */
  it("offers only the two stored payment states", () => {
    renderDrawer({ entry: entry() });

    expect(screen.getByRole("button", { name: uk.paymentStatus.PENDING })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: uk.paymentStatus.PAID })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: uk.financeRegister.overdueBadge })).not.toBeInTheDocument();
  });

  it("explains an overdue operation instead of leaving the red badge unexplained", () => {
    renderDrawer({ entry: entry({ overdue: true }) });

    expect(screen.getByText(uk.financeEntryDrawer.overdueNotice)).toBeInTheDocument();
  });

  /**
   * The module's most frequent write, in the slot the mockup gave to a
   * reminder nothing can send yet. It goes through the narrow status endpoint,
   * so it cannot blank a field the form has half-edited.
   */
  it("offers one-click «оплачено» only while the operation is unpaid", () => {
    const { onMarkPaid } = renderDrawer({ entry: entry() });

    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.markPaid }));

    expect(onMarkPaid).toHaveBeenCalledWith(expect.objectContaining({ id: "entry-1" }));
  });

  it("hides «оплачено» for an operation that is already paid", () => {
    renderDrawer({ entry: entry({ paymentStatus: "PAID" }) });

    expect(screen.queryByRole("button", { name: uk.financeEntryDrawer.markPaid })).not.toBeInTheDocument();
  });

  /** Tax and payouts are about no client, so that is a real option and not a placeholder. */
  it("lets an operation belong to no client", async () => {
    const { onSubmit } = renderDrawer();

    fireEvent.change(screen.getByLabelText(uk.financeEntryDrawer.fields.title), {
      target: { value: "Резерв на податки" },
    });
    fireEvent.change(screen.getByLabelText(uk.financeEntryDrawer.fields.amount), {
      target: { value: "18420" },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.submitIdle }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ clientId: null, amount: 18420 })),
    );
  });

  it("sends blank optional fields as null rather than as empty strings", async () => {
    const { onSubmit } = renderDrawer();

    fireEvent.change(screen.getByLabelText(uk.financeEntryDrawer.fields.title), {
      target: { value: "  Meta Ads  " },
    });
    fireEvent.change(screen.getByLabelText(uk.financeEntryDrawer.fields.amount), {
      target: { value: "3400" },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.submitIdle }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Meta Ads",
          description: null,
          counterparty: null,
          dueDate: null,
          invoiceNumber: null,
        }),
      ),
    );
  });

  it("only offers deletion for an operation that exists", () => {
    renderDrawer();
    expect(screen.queryByRole("button", { name: uk.financeEntryDrawer.deleteLabel })).not.toBeInTheDocument();

    renderDrawer({ entry: entry() });
    expect(screen.getByRole("button", { name: uk.financeEntryDrawer.deleteLabel })).toBeInTheDocument();
  });

  /** The recipient picker is what puts a payout on a member's «Моя зп». */
  it("offers a team-member recipient for a payout and sends it", async () => {
    const props = renderDrawer();
    // substring match: the recipient label also carries its hint text
    const field = (label: string) => screen.getByLabelText(label, { exact: false });

    expect(screen.queryByLabelText(uk.financeEntryDrawer.fields.recipient, { exact: false })).not.toBeInTheDocument();

    fireEvent.change(field(uk.financeEntryDrawer.fields.type), { target: { value: "PAYOUT" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.recipient), { target: { value: "member-1" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.title), { target: { value: "Зарплата" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.amount), { target: { value: "20000" } });
    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.submitIdle }));

    await waitFor(() =>
      expect(props.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ type: "PAYOUT", recipientUserId: "member-1" }),
      ),
    );
  });

  it("offers a freelancer no team payout, but keeps an existing one", () => {
    const options = () =>
      Array.from(
        (screen.getByLabelText(uk.financeEntryDrawer.fields.type) as HTMLSelectElement).options,
      ).map((option) => option.value);
    renderDrawer({ role: "FREELANCER" });
    expect(options()).not.toContain("PAYOUT");
    cleanup();
    renderDrawer({ role: "FREELANCER", entry: entry({ type: "PAYOUT", direction: "OUT" }) });
    expect(options()).toContain("PAYOUT");
  });

  it("never sends a recipient on a type other than a payout", async () => {
    const props = renderDrawer();
    // substring match: the recipient label also carries its hint text
    const field = (label: string) => screen.getByLabelText(label, { exact: false });

    fireEvent.change(field(uk.financeEntryDrawer.fields.type), { target: { value: "PAYOUT" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.recipient), { target: { value: "member-1" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.type), { target: { value: "EXPENSE" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.title), { target: { value: "Meta Ads" } });
    fireEvent.change(field(uk.financeEntryDrawer.fields.amount), { target: { value: "3400" } });
    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.submitIdle }));

    await waitFor(() =>
      expect(props.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ recipientUserId: null })),
    );
  });

  /** The reminder emails a real person, so it asks once before it sends. */
  it("asks before emailing the client a payment reminder, then says when it went", async () => {
    const onRemindClient = vi
      .fn()
      .mockResolvedValue({ sentTo: "hello@brookside.test", remindedAt: new Date().toISOString() });
    renderDrawer({ entry: entry(), onRemindClient });

    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.remindClient }));
    expect(onRemindClient).not.toHaveBeenCalled();
    expect(screen.getByText(/Надіслати Brookside Wellness лист-нагадування/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.reminderSend }));

    await waitFor(() => expect(onRemindClient).toHaveBeenCalledWith(expect.objectContaining({ id: "entry-1" })));
    expect(await screen.findByText(/Нагадування надіслано/)).toBeInTheDocument();
    // A second one the same day would be refused by the server, so it is not offered.
    expect(screen.getByRole("button", { name: uk.financeEntryDrawer.remindClient })).toBeDisabled();
  });

  it("offers no reminder for a paid invoice or one with no client", () => {
    const onRemindClient = vi.fn();
    renderDrawer({ entry: entry({ paymentStatus: "PAID" }), onRemindClient });
    expect(screen.queryByRole("button", { name: uk.financeEntryDrawer.remindClient })).not.toBeInTheDocument();
    cleanup();

    renderDrawer({ entry: entry({ clientId: null, clientName: null }), onRemindClient });
    expect(screen.queryByRole("button", { name: uk.financeEntryDrawer.remindClient })).not.toBeInTheDocument();
  });

  it("shows the server's reason when the reminder can't go", async () => {
    const onRemindClient = vi
      .fn()
      .mockRejectedValue(new ApiError(400, "No email", "CLIENT_HAS_NO_EMAIL"));
    renderDrawer({ entry: entry(), onRemindClient });

    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.remindClient }));
    fireEvent.click(screen.getByRole("button", { name: uk.financeEntryDrawer.reminderSend }));

    expect(await screen.findByText(uk.apiError.clientHasNoEmail)).toBeInTheDocument();
  });

  it("downloads the invoice PDF for a client's income, paid or not", async () => {
    const onDownloadInvoice = vi.fn().mockResolvedValue(undefined);
    renderDrawer({ entry: entry({ paymentStatus: "PAID" }), onDownloadInvoice });

    fireEvent.click(screen.getByRole("button", { name: uk.invoicePdf.download }));

    await waitFor(() => expect(onDownloadInvoice).toHaveBeenCalledWith(expect.objectContaining({ id: "entry-1" })));
  });

  it("offers no PDF for an operation with no client, and says when the PDF fails", async () => {
    const onDownloadInvoice = vi.fn().mockRejectedValue(new Error("pdf"));
    renderDrawer({ entry: entry({ clientId: null, clientName: null }), onDownloadInvoice });
    expect(screen.queryByRole("button", { name: uk.invoicePdf.download })).not.toBeInTheDocument();
    cleanup();

    renderDrawer({ entry: entry(), onDownloadInvoice });
    fireEvent.click(screen.getByRole("button", { name: uk.invoicePdf.download }));
    expect(await screen.findByText(uk.invoicePdf.error)).toBeInTheDocument();
  });
});
