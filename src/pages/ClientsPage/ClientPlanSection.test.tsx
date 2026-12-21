import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getClientPlan,
  markClientMonthItem,
  updateClientPackage,
  updateClientStage,
  type ClientPlan,
} from "../../api/clients";
import { LocaleProvider } from "../../i18n/LocaleProvider";
import { ClientPlanSection } from "./ClientPlanSection";

vi.mock("../../api/clients", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/clients")>()),
  getClientPlan: vi.fn(),
  updateClientPackage: vi.fn(),
  updateClientStage: vi.fn(),
  markClientMonthItem: vi.fn(),
}));

const plan = (overrides: Partial<ClientPlan> = {}): ClientPlan => ({
  stage: "ACTIVE",
  pkg: {
    smm: true,
    shoot: true,
    target: false,
    postsPerMonth: 12,
    storiesPerMonth: 20,
    reelsPerMonth: 4,
    paymentTerms: "SPLIT",
    cycleStartDay: 20,
    monthlyAmount: 21000,
  },
  month: {
    start: "2026-12-20",
    end: "2027-01-19",
    items: [
      { key: "PLAN", done: false, fromFinance: false, doneBy: null, amount: null, due: null },
      { key: "SHOOT", done: true, fromFinance: false, doneBy: "Лєра", amount: null, due: null },
      { key: "ADVANCE", done: true, fromFinance: true, doneBy: null, amount: 10500, due: "2026-12-24" },
      { key: "PUBLISHED", done: false, fromFinance: false, doneBy: null, amount: null, due: null },
      { key: "REPORT", done: false, fromFinance: false, doneBy: null, amount: null, due: null },
      { key: "REST", done: false, fromFinance: false, doneBy: null, amount: 10500, due: "2027-01-19" },
    ],
  },
  ...overrides,
});

function renderSection(canManage = true, canEdit = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LocaleProvider>
        <ClientPlanSection clientId="c1" canManage={canManage} canEdit={canEdit} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("ClientPlanSection", () => {
  beforeEach(() => {
    vi.mocked(getClientPlan).mockReset();
    vi.mocked(updateClientPackage).mockReset();
    vi.mocked(updateClientStage).mockReset();
    vi.mocked(markClientMonthItem).mockReset();
  });

  it("shows the path, the package and the month built from it", async () => {
    vi.mocked(getClientPlan).mockResolvedValue(plan());
    renderSection();

    expect(await screen.findByText("Шлях клієнта")).toBeInTheDocument();
    expect(screen.getByText("Ведемо")).toBeInTheDocument();
    expect(screen.getByText("Пакет клієнта")).toBeInTheDocument();
    expect(screen.getByText("Аванс отримано")).toBeInTheDocument();
    expect(screen.getByText(/з «Фінансів»/)).toBeInTheDocument();
    expect(screen.getByText("відмітка: Лєра")).toBeInTheDocument();
    expect(screen.getByText("2 з 6")).toBeInTheDocument();
    // The advance came from «Фінанси», so it can't be unticked here.
    expect(screen.getByRole("button", { name: "Зняти позначку: Аванс отримано" })).toBeDisabled();
  });

  it("ticks an item of the month", async () => {
    vi.mocked(getClientPlan).mockResolvedValue(plan());
    vi.mocked(markClientMonthItem).mockResolvedValue(plan());
    renderSection();

    fireEvent.click(await screen.findByRole("button", { name: "Позначити: Контент-план погоджено" }));
    await waitFor(() => expect(markClientMonthItem).toHaveBeenCalledWith("c1", "PLAN", true));
  });

  it("lets the owner move the client along the path and change the package", async () => {
    vi.mocked(getClientPlan).mockResolvedValue(plan());
    vi.mocked(updateClientStage).mockResolvedValue(plan({ stage: "PAUSED" }));
    vi.mocked(updateClientPackage).mockResolvedValue(plan());
    renderSection();

    fireEvent.click(await screen.findByRole("button", { name: /Пауза/ }));
    await waitFor(() => expect(updateClientStage).toHaveBeenCalledWith("c1", "PAUSED"));

    fireEvent.click(screen.getByRole("button", { name: "Змінити" }));
    fireEvent.click(screen.getByLabelText("Таргет"));
    fireEvent.click(screen.getByRole("button", { name: "Зберегти" }));
    await waitFor(() =>
      expect(updateClientPackage).toHaveBeenCalledWith("c1", expect.objectContaining({ target: true, cycleStartDay: 20 })),
    );
  });

  it("shows a member the work without the money or the edit controls", async () => {
    vi.mocked(getClientPlan).mockResolvedValue(
      plan({
        pkg: { ...plan().pkg, paymentTerms: null, monthlyAmount: null },
        month: { ...plan().month, items: plan().month.items.filter((item) => item.amount === null) },
      }),
    );
    renderSection(false, true);

    expect(await screen.findByText("Контент-план погоджено")).toBeInTheDocument();
    expect(screen.queryByText("Аванс отримано")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Змінити" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Пауза/ })).not.toBeInTheDocument();
  });
});
