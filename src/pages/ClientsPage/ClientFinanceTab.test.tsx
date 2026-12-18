import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Finance, FinanceEntry } from "../../api/finance";
import { getFinance } from "../../api/finance";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { uk } from "../../i18n/locales/uk";
import { ClientFinanceTab } from "./ClientFinanceTab";

vi.mock("../../api/finance", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/finance")>()),
  getFinance: vi.fn(),
}));

const canView = vi.fn(() => true);
vi.mock("../../hooks/useAuth", () => ({
  useAuth: () => ({ canView, canEdit: () => false }),
}));

const getFinanceMock = vi.mocked(getFinance);
const TODAY = new Date(2026, 11, 18, 10, 0);

function entry(overrides: Partial<FinanceEntry> = {}): FinanceEntry {
  return {
    id: "e-1",
    type: "INCOME",
    direction: "IN",
    title: "Оплата за грудень",
    description: null,
    amount: 12000,
    currency: "UAH",
    clientId: "client-1",
    clientName: "Кавʼярня",
    counterparty: null,
    entryDate: "2026-12-05",
    dueDate: null,
    paymentStatus: "PAID",
    overdue: false,
    paymentMethod: "CARD",
    invoiceNumber: null,
    carriedOver: false,
    recipientUserId: null,
    clientRemindedAt: null,
    ...overrides,
  } as FinanceEntry;
}

function finance(month: string, entries: FinanceEntry[] = []): Finance {
  return {
    month,
    currency: "UAH",
    selectedClientId: "client-1",
    selectedType: null,
    clients: [],
    members: [],
    summary: {
      income: 0,
      incomeDeltaPercent: null,
      expenses: 0,
      expensesDeltaPercent: null,
      netProfit: 0,
      netProfitDeltaPercent: null,
      taxReserve: 0,
      taxReserveGoal: 0,
      taxReservePercentOfGoal: 0,
      overdueReceivable: 0,
      overdueCount: 0,
    },
    flow: [],
    entries,
  } as Finance;
}

function renderTab() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>{children}</LocaleProvider>
    </QueryClientProvider>
  );
  return render(<ClientFinanceTab clientId="client-1" />, { wrapper });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(TODAY);
  canView.mockReturnValue(true);
  getFinanceMock.mockReset();
  getFinanceMock.mockImplementation((month) => Promise.resolve(finance(month)));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ClientFinanceTab", () => {
  it("reads this month for this client and sums what came in, what is owed and what is late", async () => {
    getFinanceMock.mockImplementation((month) =>
      Promise.resolve(
        finance(month, [
          entry({ id: "paid", amount: 12000 }),
          entry({ id: "owed", title: "Таргет", amount: 5000, paymentStatus: "PENDING", entryDate: "2026-12-10" }),
          entry({
            id: "late",
            title: "Зйомка",
            amount: 3000,
            paymentStatus: "PENDING",
            overdue: true,
            entryDate: "2026-12-01",
          }),
        ]),
      ),
    );

    renderTab();

    expect(await screen.findByText("Зйомка")).toBeInTheDocument();
    expect(getFinanceMock).toHaveBeenCalledWith("2026-12", "client-1", null);
    const summary = screen.getByText(uk.clientFinanceTab.received).closest("dl")!;
    expect(summary.textContent).toContain("12");
    expect(summary.textContent).toMatch(/Очікується₴8\s000/);
    expect(summary.textContent).toMatch(/Прострочено₴3\s000/);
    const items = screen.getAllByRole("listitem");
    expect(items[0].textContent).toContain("Зйомка");
  });

  it("says so when the month has nothing for this client", async () => {
    renderTab();
    expect(await screen.findByText(uk.clientFinanceTab.empty)).toBeInTheDocument();
  });

  it("walks to the previous month", async () => {
    renderTab();
    await screen.findByText(uk.clientFinanceTab.empty);
    fireEvent.click(screen.getByRole("button", { name: uk.clientFinanceTab.previousMonth }));
    await waitFor(() => expect(getFinanceMock).toHaveBeenCalledWith("2026-11", "client-1", null));
  });

  it("shows no money to a member without access to finances and asks for nothing", () => {
    canView.mockReturnValue(false);
    renderTab();
    expect(screen.getByText(uk.clientFinanceTab.noAccess)).toBeInTheDocument();
    expect(getFinanceMock).not.toHaveBeenCalled();
  });
});
